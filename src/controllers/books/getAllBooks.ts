import { Handler } from 'express';
import { bookBase } from '../../db';
import { toBookDto } from '../../utils/bookMapper';

const SORT_COLUMN_MAP: Record<string, string> = {
  price: 'book.hardPrice',
  title: 'book.title',
  author: 'book.author',
  rating: 'book.rating',
  date: 'book.sortDate',
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const parseGenreIds = (raw: unknown): string[] => {
  if (!raw) {
    return [];
  }
  const items = Array.isArray(raw) ? raw.map(String) : String(raw).split(',');
  return items
    .map((id) => id.trim())
    .filter((id) => UUID_REGEX.test(id));
};

const getAllBooks: Handler = async (req, res, next) => {
  try {
    const page = Math.max(0, Number(req.query.page ?? req.query.currentPage ?? 0) || 0);
    const pageSizeRaw = Number(req.query.pageSize ?? 4);
    const pageSize = Number.isNaN(pageSizeRaw) ? 4 : pageSizeRaw;

    const genreIds = parseGenreIds(req.query.genres ?? req.query.genre);

    const minPriceParam = Number(req.query.minPrice ?? 0) || 0;
    const maxPriceParam = Number(req.query.maxPrice ?? 0) || 0;

    const searchRaw = req.query.search ?? req.query.query ?? '';
    const search = typeof searchRaw === 'string' ? searchRaw.trim() : '';

    const sortKey = typeof req.query.sort === 'string' ? req.query.sort : 'rating';
    const sortColumn = SORT_COLUMN_MAP[sortKey] ?? 'book.rating';
    const sortOrder =
      typeof req.query.order === 'string' && req.query.order.toUpperCase() === 'ASC'
        ? 'ASC'
        : 'DESC';

    const qb = bookBase
      .createQueryBuilder('book')
      .leftJoinAndSelect('book.genres', 'genre')
      .leftJoinAndSelect('book.variants', 'variant');

    if (genreIds.length > 0) {
      qb.andWhere(
        'EXISTS (SELECT 1 FROM book_genres bg WHERE bg."bookId" = book."bookId" AND bg."genreId" IN (:...genreIds))',
        { genreIds },
      );
    }

    if (minPriceParam > 0 && maxPriceParam > 0 && maxPriceParam >= minPriceParam) {
      qb.andWhere('book.hardPrice >= :minVal AND book.hardPrice <= :maxVal', {
        minVal: Number((minPriceParam / 100).toFixed(5)),
        maxVal: maxPriceParam / 100,
      });
    } else if (minPriceParam > 0 && maxPriceParam <= 0) {
      qb.andWhere('book.hardPrice >= :minVal', {
        minVal: Number((minPriceParam / 100).toFixed(5)),
      });
    } else if (maxPriceParam > 0 && minPriceParam <= 0) {
      qb.andWhere('book.hardPrice <= :maxVal', {
        maxVal: maxPriceParam / 100,
      });
    }

    if (search.length > 0) {
      qb.andWhere('(book.title ILIKE :q OR book.author ILIKE :q)', {
        q: `%${search}%`,
      });
    }

    qb.orderBy(sortColumn, sortOrder).addOrderBy('book.bookId', 'ASC');

    if (pageSize > 0) {
      qb.skip(page * pageSize).take(pageSize);
    }

    const [books, totalBooks] = await qb.getManyAndCount();

    const stats = await bookBase
      .createQueryBuilder('b')
      .select('MIN(LEAST(b.hardPrice, b.paperPrice))', 'minVal')
      .addSelect('MAX(GREATEST(b.hardPrice, b.paperPrice))', 'maxVal')
      .getRawOne<{ minVal: number | null; maxVal: number | null }>();

    const minPrice = stats?.minVal != null ? Math.floor(Number(stats.minVal) * 100) : 0;
    const maxPrice = stats?.maxVal != null ? Math.ceil(Number(stats.maxVal) * 100) : 0;

    return res.status(200).json({
      books: books.map(toBookDto),
      minPrice,
      maxPrice,
      totalBooks,
    });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in getAllBooks service';
    }
    return next(err);
  }
};

export default getAllBooks;
