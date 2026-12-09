import { Handler } from 'express';
import { verifyAccessToken } from '../utils/token';
import generateError from '../utils/generateError';
import { userBase } from '../db';

export const extractTokenFromHeader = (authHeader?: string): string | null => {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2) {
    return null;
  }

  const [scheme, token] = parts;
  // Accept standard 'Bearer' and tolerate legacy 'Berear' typo from older frontend client
  if (!/^(Bearer|Berear)$/i.test(scheme) || !token) {
    return null;
  }

  return token;
};

const verifyAccess: Handler = async (req, _res, next) => {
  try {
    const accessToken = extractTokenFromHeader(req.headers.authorization);

    if (!accessToken) {
      throw generateError('Authorization token is required', 401);
    }

    const decoded = verifyAccessToken(accessToken);
    if (!decoded?.id) {
      throw generateError('Invalid access token', 401);
    }

    const user = await userBase.findOne({ where: { id: decoded.id } });
    if (!user) {
      throw generateError('User not found or has been deleted', 401);
    }

    if (decoded.tokenVersion !== undefined && decoded.tokenVersion !== user.tokenVersion) {
      throw generateError('Session has been logged out. Please log in again', 401);
    }

    req.user = user;
    return next();
  } catch (e) {
    const err = e as Error & { text?: string; status?: number };
    if (err.name === 'JsonWebTokenError') {
      err.text = 'Invalid access token';
      err.status = 401;
    } else if (err.name === 'TokenExpiredError') {
      err.text = 'Access token expired';
      err.status = 401;
    } else if (!err.text) {
      err.text = 'Authentication error';
      err.status = err.status ?? 401;
    }
    return next(err);
  }
};

export default verifyAccess;
