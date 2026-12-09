import fs from 'fs';
import dotenv from 'dotenv';
import path from 'path';

const rootDir = path.resolve(__dirname, '..');

const parseEnvFile = (filePath: string): Record<string, string> => {
  if (!fs.existsSync(filePath)) {
    return {};
  }
  return dotenv.parse(fs.readFileSync(filePath));
};

// 1. Read fallback defaults and local .env without polluting process.env.
// Priority: real runtime process.env > .env > default.env
const defaultEnv = parseEnvFile(path.join(rootDir, 'default.env'));
const localEnv = parseEnvFile(path.join(rootDir, '.env'));

const getExplicitEnv = (key: string): string | undefined => {
  const runtimeVal = process.env[key];
  if (runtimeVal !== undefined && runtimeVal !== '') {
    return runtimeVal;
  }
  if (localEnv[key] !== undefined && localEnv[key] !== '') {
    return localEnv[key];
  }
  return undefined;
};

const getEnv = (key: string, fallback = ''): string => {
  const explicit = getExplicitEnv(key);
  if (explicit !== undefined) {
    return explicit;
  }
  if (defaultEnv[key] !== undefined && defaultEnv[key] !== '') {
    return defaultEnv[key];
  }
  return fallback;
};

const nodeEnv = getEnv('NODE_ENV', 'development');
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = nodeEnv;
}
const isProduction = nodeEnv === 'production';
const port = Number(getEnv('PORT', '5000')) || 5000;

// In production behind Nginx, if PUBLIC_BASE_URL is not set in .env, default to '' (relative /static/...)
// instead of falling back to default.env's http://localhost:5000.
const rawPublicBaseUrl = isProduction
  ? (getExplicitEnv('PUBLIC_BASE_URL') ?? '')
  : getEnv('PUBLIC_BASE_URL', `http://localhost:${port}`);
const publicBaseUrl = rawPublicBaseUrl.replace(/\/+$/, '');

const rawClientOrigins = isProduction
  ? (getExplicitEnv('CLIENT_URL') ?? publicBaseUrl)
  : getEnv('CLIENT_URL', 'http://localhost:3000,http://localhost:5173');

const clientOrigins = rawClientOrigins
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const extractOrigin = (urlStr: string): string | null => {
  try {
    return new URL(urlStr).origin;
  } catch {
    return null;
  }
};

const isHttpsPublicUrl = publicBaseUrl.startsWith('https://');
const explicitCookieSecure = getExplicitEnv('COOKIE_SECURE');
const cookieSecure =
  explicitCookieSecure !== undefined
    ? explicitCookieSecure === 'true'
    : isHttpsPublicUrl;

type CookieSameSite = 'lax' | 'strict' | 'none';

const resolveCookieSameSite = (): CookieSameSite => {
  const explicitSameSite = getExplicitEnv('COOKIE_SAME_SITE')?.toLowerCase();
  if (explicitSameSite === 'lax' || explicitSameSite === 'strict') {
    return explicitSameSite;
  }
  if (explicitSameSite === 'none') {
    // Browsers reject SameSite=None when Secure is false (e.g. plain HTTP IP on VPS)
    return cookieSecure ? 'none' : 'lax';
  }

  if (!cookieSecure) {
    return 'lax';
  }

  const backendOrigin = extractOrigin(publicBaseUrl);
  const hasCrossOriginClient =
    Boolean(backendOrigin) &&
    clientOrigins.some((clientUrl) => {
      if (clientUrl === '*') return true;
      const clientOrigin = extractOrigin(clientUrl);
      return Boolean(clientOrigin) && clientOrigin !== backendOrigin;
    });

  return hasCrossOriginClient ? 'none' : 'lax';
};

const cookieSameSite = resolveCookieSameSite();

const explicitDbSync = getExplicitEnv('DB_SYNCHRONIZE');
const dbSynchronize =
  explicitDbSync !== undefined
    ? explicitDbSync === 'true'
    : isProduction
      ? false
      : getEnv('DB_SYNCHRONIZE', 'true') === 'true';

const config = {
  nodeEnv,
  isProduction,
  port,
  publicBaseUrl,
  clientOrigins,
  publicAssetsDir: path.join(rootDir, 'public'),
  uploadDir: getEnv('UPLOAD_DIR')
    ? path.resolve(getEnv('UPLOAD_DIR'))
    : path.join(rootDir, 'uploads'),
  cookies: {
    secure: cookieSecure,
    sameSite: cookieSameSite,
  },
  auth: {
    accessTokenSecret: getEnv('ACCESS_TOKEN_SECRET', 'dev_access_secret_change_in_production'),
    refreshTokenSecret: getEnv('REFRESH_TOKEN_SECRET', 'dev_refresh_secret_change_in_production'),
    accessTokenExpiresIn: getEnv('ACCESS_TOKEN_EXPIRES_IN', '1h'),
    refreshTokenExpiresIn: getEnv('REFRESH_TOKEN_EXPIRES_IN', '30d'),
  },
  db: {
    url: getEnv('DATABASE_URL', ''),
    type: 'postgres' as const,
    host: getEnv('DB_HOST', 'localhost'),
    port: Number(getEnv('DB_PORT', '5432')) || 5432,
    username: getEnv('DB_USERNAME', 'postgres'),
    password: getEnv('DB_PASSWORD', 'postgres'),
    database: getEnv('DB_NAME', 'broom'),
    ssl: getEnv('DB_SSL', 'false') === 'true',
    synchronize: dbSynchronize,
  },
};

if (
  isProduction &&
  (config.auth.accessTokenSecret.includes('dev_') ||
    config.auth.refreshTokenSecret.includes('dev_') ||
    config.auth.accessTokenSecret === 'enter your secret')
) {
  console.warn(
    '[SECURITY WARNING] Using default JWT secrets in production! Set ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET.',
  );
}

export default config;
