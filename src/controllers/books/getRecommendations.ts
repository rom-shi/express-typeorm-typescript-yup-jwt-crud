import { Handler } from 'express';
import { In } from 'typeorm';
import { bookBase } from '../../db';
import { toBookDto } from '../../utils/bookMapper';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getRecommendations: Handler = async (req, res, next) => {
  try {
    const excludeId = typeof req.query.excludeId === 'string' ? req.query.excludeId.trim() : '';
    const limit = Math.min(12, Math.max(1, Number(req.query.limit ?? 4) || 4));
    const hasValidTarget = Boolean(excludeId && UUID_REGEX.test(excludeId));

    let orderedIds: string[] = [];

    if (hasValidTarget) {
      const targetBook = await bookBase.findOne({
        where: { bookId: excludeId },
        relations: { genres: true },
      });

      const targetGenreIds = targetBook?.genres?.map((g) => g.genreId) ?? [];
      const targetAuthor = targetBook?.author?.trim() ?? '';

      const qb = bookBase
        .createQueryBuilder('book')
        .select('book.bookId', 'bookId')
        .where('book.bookId != :excludeId', { excludeId });

      if (targetGenreIds.length > 0) {
        qb.leftJoin(
          'book.genres',
          'matchedGenre',
          'matchedGenre.genreId IN (:...targetGenreIds)',
          { targetGenreIds },
        )
          .addSelect('COUNT(DISTINCT matchedGenre.genreId)', 'shared_genres')
          .groupBy('book.bookId')
          .orderBy('shared_genres', 'DESC');
      } else {
        qb.orderBy('book.available', 'DESC');
      }

      if (targetAuthor) {
        qb.addSelect(
          'CASE WHEN LOWER(book.author) = LOWER(:targetAuthor) THEN 1 ELSE 0 END',
          'same_author',
        ).setParameter('targetAuthor', targetAuthor);

        if (targetGenreIds.length > 0) {
          qb.addOrderBy('same_author', 'DESC');
        } else {
          qb.orderBy('same_author', 'DESC').addOrderBy('book.available', 'DESC');
        }
      }

      if (targetGenreIds.length > 0) {
        qb.addOrderBy('book.available', 'DESC');
      }

      qb.addOrderBy('book.rating', 'DESC')
        .addOrderBy('book.ratingCount', 'DESC')
        .addOrderBy('book.bestsaller', 'DESC')
        .addOrderBy('book.title', 'ASC')
        .limit(limit);

      const rankedRows = await qb.getRawMany<{ bookId: string }>();
      orderedIds = rankedRows.map((r) => r.bookId);
    } else {
      const topRows = await bookBase
        .createQueryBuilder('book')
        .select('book.bookId', 'bookId')
        .orderBy('book.available', 'DESC')
        .addOrderBy('book.rating', 'DESC')
        .addOrderBy('book.ratingCount', 'DESC')
        .addOrderBy('book.bestsaller', 'DESC')
        .addOrderBy('book.title', 'ASC')
        .limit(limit)
        .getRawMany<{ bookId: string }>();

      orderedIds = topRows.map((r) => r.bookId);
    }

    if (orderedIds.length === 0) {
      return res.status(200).json([]);
    }

    const books = await bookBase.find({
      where: { bookId: In(orderedIds) },
      relations: { genres: true, variants: true },
    });

    const bookMap = new Map(books.map((b) => [b.bookId, toBookDto(b)]));
    const orderedBooks = orderedIds
      .map((id) => bookMap.get(id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    return res.status(200).json(orderedBooks);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in getRecommendations service';
    }
    return next(err);
  }
};

export default getRecommendations;
