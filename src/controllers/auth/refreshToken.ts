import { Handler } from 'express';
import { userBase } from '../../db';
import { issueUserSession } from '../../services/authSession';
import { clearRefreshTokenCookie, REFRESH_COOKIE_NAME } from '../../utils/cookies';
import generateError from '../../utils/generateError';
import { verifyPassword } from '../../utils/password';
import { verifyRefreshToken } from '../../utils/token';

const refreshToken: Handler = async (req, res, next) => {
  try {
    const tokenFromCookie = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;

    if (!tokenFromCookie) {
      throw generateError('Refresh token is missing', 401);
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(tokenFromCookie);
    } catch {
      clearRefreshTokenCookie(res);
      throw generateError('Invalid or expired refresh token', 401);
    }

    const user = await userBase
      .createQueryBuilder('user')
      .addSelect('user.refreshTokenHash')
      .where('user.id = :id', { id: decoded.id })
      .getOne();

    if (!user || !user.refreshTokenHash || user.tokenVersion !== decoded.tokenVersion) {
      clearRefreshTokenCookie(res);
      throw generateError('Session is no longer valid', 401);
    }

    const isTokenMatch = await verifyPassword(tokenFromCookie, user.refreshTokenHash);
    if (!isTokenMatch) {
      clearRefreshTokenCookie(res);
      throw generateError('Invalid refresh token', 401);
    }

    const payload = await issueUserSession(res, user);

    return res.status(200).json(payload);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in refreshToken service';
    }
    return next(err);
  }
};

export default refreshToken;
