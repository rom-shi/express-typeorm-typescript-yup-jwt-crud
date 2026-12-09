import { Handler, Request } from 'express';
import { bookBase, userBase, userFavoriteBase } from '../../db';
import generateError from '../../utils/generateError';
import { toBookDto } from '../../utils/bookMapper';
import { toUserDto } from '../../utils/userMapper';

type FavoriteBody = {
  bookId: string;
};

export const syncUserFavoriteIds = async (userId: number): Promise<string[]> => {
  const rows = await userFavoriteBase.find({
    where: { userId },
    select: { id: true, bookId: true },
    order: { id: 'ASC' },
  });
  const favoriteIds = rows.map((row) => row.bookId);
  await userBase.update(userId, { favoriteBooks: favoriteIds });
  return favoriteIds;
};

export const getFavoriteBooks: Handler = async (req, res, next) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const favoriteRows = await userFavoriteBase.find({
      where: { userId: req.user.id },
      relations: {
        book: {
          genres: true,
          variants: true,
        },
      },
      order: { id: 'ASC' },
    });

    const books = favoriteRows
      .filter((row) => Boolean(row.book))
      .map((row) => toBookDto(row.book));

    return res.status(200).json(books);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in getFavoriteBooks service';
    }
    return next(err);
  }
};

export const toggleFavoriteBook: Handler = async (
  req: Request<unknown, unknown, FavoriteBody>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const bookId = req.body.bookId.trim();
    const [user, book] = await Promise.all([
      userBase.findOne({ where: { id: req.user.id } }),
      bookBase.findOne({ where: { bookId }, select: { bookId: true } }),
    ]);

    if (!user) {
      throw generateError('User not found', 404);
    }
    if (!book) {
      throw generateError('Book not found', 404);
    }

    const existing = await userFavoriteBase.findOne({
      where: { userId: user.id, bookId },
    });

    if (existing) {
      await userFavoriteBase.delete({ id: existing.id });
    } else {
      await userFavoriteBase.save(
        userFavoriteBase.create({
          userId: user.id,
          bookId,
        }),
      );
    }

    user.favoriteBooks = await syncUserFavoriteIds(user.id);

    return res.status(200).json({ user: toUserDto(user) });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in toggleFavoriteBook service';
    }
    return next(err);
  }
};

export const removeFavoriteBook: Handler = async (
  req: Request<{ bookId?: string }>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const bookId = req.params.bookId?.trim();
    if (!bookId) {
      throw generateError('bookId parameter is required', 400);
    }

    const user = await userBase.findOne({ where: { id: req.user.id } });
    if (!user) {
      throw generateError('User not found', 404);
    }

    await userFavoriteBase.delete({ userId: user.id, bookId });
    user.favoriteBooks = await syncUserFavoriteIds(user.id);

    return res.status(200).json({ user: toUserDto(user) });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in removeFavoriteBook service';
    }
    return next(err);
  }
};
