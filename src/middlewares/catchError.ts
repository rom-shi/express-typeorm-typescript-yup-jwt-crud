import { ErrorRequestHandler } from 'express';
import config from '../config';

interface ExtendedError extends Error {
  status?: number;
  text?: string;
}

export const catchError: ErrorRequestHandler = (err: ExtendedError, _req, res, _next) => {
  const status = err.status ?? 500;

  if (status >= 500) {
    console.error('[Unhandled Error]', err);
  }

  const message =
    err.text ||
    (!config.isProduction && err.message ? err.message : 'Internal server error');

  res.status(status).json({
    message,
    status,
  });
};
