import { Handler } from 'express';
import { genreBase } from '../../db';
import { GenreModel } from '../../types/models';

const getAllGenres: Handler = async (req, res, next) => {
  try {
    const includeEmpty = req.query.all === 'true';

    const rows = await genreBase
      .createQueryBuilder('genre')
      .leftJoin('genre.books', 'book')
      .select('genre.genreId', 'genreId')
      .addSelect('genre.genre', 'genre')
      .addSelect('COUNT(book.bookId)', 'countBooks')
      .groupBy('genre.genreId')
      .addGroupBy('genre.genre')
      .orderBy('genre.genre', 'ASC')
      .getRawMany<{ genreId: string; genre: string; countBooks: string }>();

    const genres: GenreModel[] = rows
      .map((row) => ({
        genreId: row.genreId,
        genre: row.genre,
        countBooks: Number(row.countBooks) || 0,
      }))
      .filter((item) => includeEmpty || (item.countBooks ?? 0) > 0);

    return res.status(200).json(genres);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in getAllGenres service';
    }
    return next(err);
  }
};

export default getAllGenres;
