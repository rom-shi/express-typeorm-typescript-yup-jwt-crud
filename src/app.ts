import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import config from './config';
import appRoutes from './routes/appRoutes';
import { catchError } from './middlewares/catchError';
import { apiRateLimiter } from './middlewares/rateLimiters';
import { ensureUploadDir } from './utils/fileStorage';
import generateError from './utils/generateError';

ensureUploadDir();

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  }),
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || config.clientOrigins.includes('*') || config.clientOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(generateError(`Origin ${origin} not allowed by CORS`, 403));
    },
    credentials: true,
  }),
);

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/static', express.static(config.publicAssetsDir));
app.use('/static', express.static(config.uploadDir));
app.use('/api', apiRateLimiter, appRoutes);

app.use((_req, _res, next) => {
  next(generateError('Route not found', 404));
});

app.use(catchError);

export default app;
