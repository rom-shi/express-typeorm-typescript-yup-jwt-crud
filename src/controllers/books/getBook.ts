import { Handler } from 'express';
import { bookBase } from '../../db';
import generateError from '../../utils/generateError';
import { toBookDto } from '../../utils/bookMapper';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getBook: Handler = async (req, res, next) => {
  try {
    const bookId = req.params.id?.trim();
    if (!bookId || !UUID_REGEX.test(bookId)) {
      throw generateError('Invalid book id', 400);
    }

    const book = await bookBase.findOne({
      where: { bookId },
      relations: { genres: true, variants: true },
    });

    if (!book) {
      throw generateError('Book not found', 404);
    }

    return res.status(200).json(toBookDto(book));
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in getBook service';
    }
    return next(err);
  }
};

export default getBook;
