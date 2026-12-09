import { Response } from 'express';
import { bookRatingBase, userBase, userFavoriteBase } from '../db';
import { User } from '../db/entities/User';
import { AuthUserResponse } from '../types/models';
import { setRefreshTokenCookie } from '../utils/cookies';
import { hashPassword } from '../utils/password';
import { signAccessToken, signRefreshToken } from '../utils/token';
import { toUserDto } from '../utils/userMapper';

export const issueUserSession = async (
  res: Response,
  user: User,
): Promise<AuthUserResponse> => {
  const accessToken = signAccessToken({
    id: user.id,
    role: user.role,
    tokenVersion: user.tokenVersion,
  });

  const refreshToken = signRefreshToken({
    id: user.id,
    tokenVersion: user.tokenVersion,
  });

  const [refreshTokenHash, favoriteRows, ratingRows] = await Promise.all([
    hashPassword(refreshToken),
    userFavoriteBase.find({
      where: { userId: user.id },
      select: { id: true, bookId: true },
      order: { id: 'ASC' },
    }),
    bookRatingBase.find({
      where: { userId: user.id },
      select: { id: true, bookId: true, rate: true },
      order: { id: 'ASC' },
    }),
  ]);
  await userBase.update(user.id, { refreshTokenHash });
  user.favoriteBooks = favoriteRows.map((row) => row.bookId);
  user.ratedBooks = ratingRows.map((row) => row.bookId);
  user.userRatings = Object.fromEntries(ratingRows.map((row) => [row.bookId, row.rate]));

  setRefreshTokenCookie(res, refreshToken);

  return {
    user: toUserDto(user),
    accessToken,
  };
};
