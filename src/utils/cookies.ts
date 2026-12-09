import { CookieOptions, Response } from 'express';
import config from '../config';

export const REFRESH_COOKIE_NAME = 'refreshToken';

const getRefreshCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: config.cookies.secure,
  sameSite: config.cookies.sameSite,
  path: '/api',
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
});

export const setRefreshTokenCookie = (res: Response, refreshToken: string): void => {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
};

export const clearRefreshTokenCookie = (res: Response): void => {
  const clearOptions = getRefreshCookieOptions();
  delete clearOptions.maxAge;
  res.clearCookie(REFRESH_COOKIE_NAME, clearOptions);
};
