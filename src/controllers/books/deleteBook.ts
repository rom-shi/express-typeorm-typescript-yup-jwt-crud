import { Handler } from 'express';
import { bookBase } from '../../db';
import generateError from '../../utils/generateError';
import { deleteStoredFile } from '../../utils/fileStorage';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const deleteBook: Handler = async (req, res, next) => {
  try {
    const bookId = req.params.id?.trim();
    if (!bookId || !UUID_REGEX.test(bookId)) {
      throw generateError('Invalid book id', 400);
    }

    const existingBook = await bookBase.findOne({
      where: { bookId },
    });

    if (!existingBook) {
      throw generateError('Book not found', 404);
    }

    const storedPhoto = existingBook.photo;

    await bookBase.delete({ bookId });

    if (
      storedPhoto &&
      !storedPhoto.startsWith('http://') &&
      !storedPhoto.startsWith('https://')
    ) {
      const remainingRefs = await bookBase.count({ where: { photo: storedPhoto } });
      if (remainingRefs === 0) {
        await deleteStoredFile(storedPhoto);
      }
    }

    return res.status(200).json({
      bookId,
      message: 'Book deleted successfully',
    });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in deleteBook service';
    }
    return next(err);
  }
};

export default deleteBook;
