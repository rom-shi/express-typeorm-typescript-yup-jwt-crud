import { Handler, Request } from 'express';
import { In } from 'typeorm';
import generateError from '../../utils/generateError';
import { saveBase64Avatar } from '../../utils/fileStorage';
import { bookBase, genreBase, variantBase } from '../../db';
import {
  buildVariantId,
  buildVariantSku,
  parseDateSortKey,
  toBookDto,
} from '../../utils/bookMapper';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type UploadBookBody = {
  photo?: string;
  author?: string;
  title?: string;
  description?: string;
  hardcover?: boolean;
  paperback?: boolean;
  rating?: number;
  ratingCount?: number;
  hardPrice?: number;
  paperPrice?: number;
  hardStockCount?: number;
  paperStockCount?: number;
  available?: boolean;
  news?: boolean;
  bestsaller?: boolean;
  date?: string;
  genre?: string[];
};

const normalizeDateStr = (raw?: string): string => {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }
  // Support HTML <input type="date"> YYYY-MM-DD as well as DD-MM-YYYY
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  }
  return trimmed;
};

const uploadBook: Handler = async (
  req: Request<unknown, unknown, UploadBookBody>,
  res,
  next,
) => {
  try {
    const {
      photo,
      author,
      title,
      description,
      hardcover,
      paperback,
      rating,
      ratingCount,
      hardPrice,
      paperPrice,
      hardStockCount,
      paperStockCount,
      available,
      news,
      bestsaller,
      date,
      genre,
    } = req.body;

    if (!title?.trim()) {
      throw generateError('Book title is required', 400);
    }
    if (!author?.trim()) {
      throw generateError('Author is required', 400);
    }

    const existingBook = await bookBase.findOne({ where: { title: title.trim() } });
    if (existingBook) {
      throw generateError('This book already exists', 409);
    }

    let storedPhoto: string | null = null;
    const rawPhoto = photo?.trim() ?? '';
    if (rawPhoto) {
      if (rawPhoto.startsWith('data:image/')) {
        storedPhoto = await saveBase64Avatar(rawPhoto);
      } else {
        storedPhoto = rawPhoto;
      }
    }

    const validGenreIds = Array.isArray(genre)
      ? genre.map((id) => String(id).trim()).filter((id) => UUID_REGEX.test(id))
      : [];

    const genres =
      validGenreIds.length > 0
        ? await genreBase.find({ where: { genreId: In(validGenreIds) } })
        : [];

    const dateStr = normalizeDateStr(date);
    const hasHard = hardcover ?? true;
    const hasPaper = paperback ?? true;
    const hardVal = Math.max(0, Number(hardPrice ?? 0) || 0);
    const paperVal = Math.max(0, Number(paperPrice ?? 0) || 0);

    const resolvedHardStock = hasHard
      ? Math.max(0, Math.floor(Number(hardStockCount ?? 25)))
      : 0;
    const resolvedPaperStock = hasPaper
      ? Math.max(0, Math.floor(Number(paperStockCount ?? 35)))
      : 0;

    const isHardAvailable = hasHard && hardVal > 0 && resolvedHardStock > 0;
    const isPaperAvailable = hasPaper && paperVal > 0 && resolvedPaperStock > 0;
    const isAvailable = (available ?? true) && (isHardAvailable || isPaperAvailable);

    const formattedDescription = (description ?? '')
      .trim()
      .replace(/\r\n/g, '\n')
      .replace(/\n{2,}/g, '<br/><br/>')
      .replace(/\n/g, '<br/>');

    const newBook = await bookBase.save(
      bookBase.create({
        photo: storedPhoto,
        author: author.trim(),
        title: title.trim(),
        description: formattedDescription,
        hardcover: isHardAvailable,
        paperback: isPaperAvailable,
        rating: Math.min(5, Math.max(0, Number(rating ?? 0) || 0)),
        ratingCount: Math.max(0, Math.floor(Number(ratingCount ?? 0) || 0)),
        hardPrice: hardVal,
        paperPrice: paperVal,
        available: isAvailable,
        news: Boolean(news),
        bestsaller: Boolean(bestsaller),
        date: dateStr,
        sortDate: parseDateSortKey(dateStr),
        genres,
        user: req.user ?? null,
      }),
    );

    const createdVariants = await variantBase.save([
      variantBase.create({
        variantId: buildVariantId(newBook.bookId, 'hard'),
        sku: buildVariantSku(newBook.bookId, 'hard'),
        bookId: newBook.bookId,
        coverType: 'hard',
        price: hardVal,
        available: isAvailable && isHardAvailable,
        stockCount: isAvailable ? resolvedHardStock : 0,
      }),
      variantBase.create({
        variantId: buildVariantId(newBook.bookId, 'paper'),
        sku: buildVariantSku(newBook.bookId, 'paper'),
        bookId: newBook.bookId,
        coverType: 'paper',
        price: paperVal,
        available: isAvailable && isPaperAvailable,
        stockCount: isAvailable ? resolvedPaperStock : 0,
      }),
    ]);

    newBook.variants = createdVariants;

    return res.status(201).json({ book: toBookDto(newBook) });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in uploadBook service';
    }
    return next(err);
  }
};

export default uploadBook;
