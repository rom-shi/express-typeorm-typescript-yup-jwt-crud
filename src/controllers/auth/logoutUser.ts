import { Handler } from 'express';
import { userBase } from '../../db';
import { extractTokenFromHeader } from '../../middlewares/verifyAccess';
import { clearRefreshTokenCookie, REFRESH_COOKIE_NAME } from '../../utils/cookies';
import { verifyAccessToken, verifyRefreshToken } from '../../utils/token';

const resolveUserIdForLogout = (
  authHeader?: string,
  refreshCookie?: string,
): number | null => {
  const accessToken = extractTokenFromHeader(authHeader);
  if (accessToken) {
    try {
      const decoded = verifyAccessToken(accessToken);
      if (decoded?.id) {
        return decoded.id;
      }
    } catch {
      // Ignore expired/invalid access token and try refresh cookie next
    }
  }

  if (refreshCookie) {
    try {
      const decoded = verifyRefreshToken(refreshCookie);
      if (decoded?.id) {
        return decoded.id;
      }
    } catch {
      // Ignore invalid refresh cookie
    }
  }

  return null;
};

const logoutUser: Handler = async (req, res, next) => {
  try {
    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const userId =
      req.user?.id ?? resolveUserIdForLogout(req.headers.authorization, cookieToken);

    if (userId) {
      await userBase
        .createQueryBuilder()
        .update()
        .set({
          refreshTokenHash: null,
          tokenVersion: () => '"tokenVersion" + 1',
        })
        .where('id = :id', { id: userId })
        .execute();
    }

    clearRefreshTokenCookie(res);

    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in logoutUser service';
    }
    return next(err);
  }
};

export default logoutUser;
