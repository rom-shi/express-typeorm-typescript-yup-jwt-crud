import { Handler, Request } from 'express';
import { bookBase, bookRatingBase, userBase } from '../../db';
import generateError from '../../utils/generateError';
import { toBookDto } from '../../utils/bookMapper';
import { toUserDto } from '../../utils/userMapper';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RateBookBody = {
  rate: number;
};

export const syncUserRatingsFromDb = async (
  userId: number,
): Promise<{ ratedBooks: string[]; userRatings: Record<string, number> }> => {
  const rows = await bookRatingBase.find({
    where: { userId },
    select: { id: true, bookId: true, rate: true },
    order: { id: 'ASC' },
  });

  const ratedBooks: string[] = [];
  const userRatings: Record<string, number> = {};

  for (const row of rows) {
    ratedBooks.push(row.bookId);
    userRatings[row.bookId] = row.rate;
  }

  await userBase.update(userId, { ratedBooks, userRatings });
  return { ratedBooks, userRatings };
};

export const rateBook: Handler = async (
  req: Request<{ id?: string }, unknown, RateBookBody>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const bookId = req.params.id?.trim();
    if (!bookId || !UUID_REGEX.test(bookId)) {
      throw generateError('Invalid book id', 400);
    }

    const rate = Math.round(Number(req.body.rate));
    if (Number.isNaN(rate) || rate < 1 || rate > 5) {
      throw generateError('Rating must be an integer between 1 and 5', 400);
    }

    const user = await userBase.findOne({ where: { id: req.user.id } });
    if (!user) {
      throw generateError('User not found', 404);
    }

    const book = await bookBase.findOne({
      where: { bookId },
      relations: { genres: true, variants: true },
    });
    if (!book) {
      throw generateError('Book not found', 404);
    }

    const existingRating = await bookRatingBase.findOne({
      where: {
        userId: user.id,
        bookId,
      },
    });

    const currentCount = Number(book.ratingCount ?? 0);
    const currentRating = Number(book.rating ?? 0);
    let nextCount = currentCount;
    let nextRating = currentRating;

    if (existingRating) {
      const oldRate = existingRating.rate;
      nextCount = Math.max(1, currentCount);
      const rawAvg = (currentRating * nextCount - oldRate + rate) / nextCount;
      nextRating = Number(Math.min(5, Math.max(1, rawAvg)).toFixed(2));

      existingRating.rate = rate;
      await bookRatingBase.save(existingRating);
    } else {
      nextCount = currentCount + 1;
      const rawAvg = (currentRating * currentCount + rate) / nextCount;
      nextRating = Number(Math.min(5, Math.max(1, rawAvg)).toFixed(2));

      await bookRatingBase.save(
        bookRatingBase.create({
          userId: user.id,
          bookId,
          rate,
        }),
      );
    }

    await bookBase.update(
      { bookId },
      {
        rating: nextRating,
        ratingCount: nextCount,
      },
    );
    book.rating = nextRating;
    book.ratingCount = nextCount;

    const synced = await syncUserRatingsFromDb(user.id);
    user.ratedBooks = synced.ratedBooks;
    user.userRatings = synced.userRatings;

    return res.status(200).json({
      book: toBookDto(book),
      user: toUserDto(user),
    });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in rateBook service';
    }
    return next(err);
  }
};

export const removeBookRating: Handler = async (
  req: Request<{ id?: string }>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const bookId = req.params.id?.trim();
    if (!bookId || !UUID_REGEX.test(bookId)) {
      throw generateError('Invalid book id', 400);
    }

    const user = await userBase.findOne({ where: { id: req.user.id } });
    if (!user) {
      throw generateError('User not found', 404);
    }

    const book = await bookBase.findOne({
      where: { bookId },
      relations: { genres: true, variants: true },
    });
    if (!book) {
      throw generateError('Book not found', 404);
    }

    const existingRating = await bookRatingBase.findOne({
      where: { userId: user.id, bookId },
    });

    if (!existingRating) {
      const synced = await syncUserRatingsFromDb(user.id);
      user.ratedBooks = synced.ratedBooks;
      user.userRatings = synced.userRatings;

      return res.status(200).json({
        book: toBookDto(book),
        user: toUserDto(user),
      });
    }

    const currentCount = Number(book.ratingCount ?? 0);
    const currentRating = Number(book.rating ?? 0);
    const oldRate = existingRating.rate;

    await bookRatingBase.remove(existingRating);

    const nextCount = Math.max(0, currentCount - 1);
    const nextRating =
      nextCount === 0
        ? 0
        : Number(
            Math.min(5, Math.max(0, (currentRating * currentCount - oldRate) / nextCount)).toFixed(
              2,
            ),
          );

    await bookBase.update(
      { bookId },
      {
        rating: nextRating,
        ratingCount: nextCount,
      },
    );
    book.rating = nextRating;
    book.ratingCount = nextCount;

    const synced = await syncUserRatingsFromDb(user.id);
    user.ratedBooks = synced.ratedBooks;
    user.userRatings = synced.userRatings;

    return res.status(200).json({
      book: toBookDto(book),
      user: toUserDto(user),
    });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in removeBookRating service';
    }
    return next(err);
  }
};

export default rateBook;
