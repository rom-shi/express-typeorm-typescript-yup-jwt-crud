import { Handler } from 'express';
import { bookRatingBase, userBase, userFavoriteBase } from '../../db';
import generateError from '../../utils/generateError';
import { toUserDto } from '../../utils/userMapper';

const getUser: Handler = async (req, res, next) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const [user, favoriteRows, ratingRows] = await Promise.all([
      userBase.findOne({ where: { id: req.user.id } }),
      userFavoriteBase.find({
        where: { userId: req.user.id },
        select: { id: true, bookId: true },
        order: { id: 'ASC' },
      }),
      bookRatingBase.find({
        where: { userId: req.user.id },
        select: { id: true, bookId: true, rate: true },
        order: { id: 'ASC' },
      }),
    ]);
    if (!user) {
      throw generateError('User not found', 404);
    }

    user.favoriteBooks = favoriteRows.map((row) => row.bookId);
    user.ratedBooks = ratingRows.map((row) => row.bookId);
    user.userRatings = Object.fromEntries(ratingRows.map((row) => [row.bookId, row.rate]));

    return res.status(200).json(toUserDto(user));
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in getUser service';
    }
    return next(err);
  }
};

export default getUser;
