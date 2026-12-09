import { v5 as uuidv5 } from 'uuid';
import { Book } from '../db/entities/Book';
import { BookVariant, CoverType } from '../db/entities/BookVariant';
import { Comment } from '../db/entities/Comment';
import { BookModel, BookVariantModel, CommentModel } from '../types/models';
import { resolvePublicPhotoUrl } from './userMapper';

const VARIANT_UUID_NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';

export const buildVariantId = (bookId: string, coverType: CoverType): string => {
  return uuidv5(`${bookId}:${coverType}`, VARIANT_UUID_NAMESPACE);
};

export const buildVariantSku = (bookId: string, coverType: CoverType): string => {
  const shortCode = bookId.replace(/-/g, '').slice(0, 8).toUpperCase();
  return `BR-${shortCode}-${coverType.toUpperCase()}`;
};

export const parseDateSortKey = (dateStr?: string | null): number => {
  if (!dateStr) {
    return 0;
  }
  const parts = dateStr.trim().split('-');
  if (parts.length !== 3) {
    return 0;
  }
  const day = Number(parts[0]) || 0;
  const month = Number(parts[1]) || 0;
  const year = Number(parts[2]) || 0;
  return year * 10000 + month * 100 + day;
};

export const formatCommentTimer = (d: Date = new Date()): string => {
  const pad = (n: number): string => String(n).padStart(2, '0');
  const day = pad(d.getDate());
  const month = pad(d.getMonth() + 1);
  const year = d.getFullYear();
  const rawHours = d.getHours();
  const ampm = rawHours >= 12 ? 'pm' : 'am';
  const hours12 = rawHours % 12 || 12;
  const minutes = pad(d.getMinutes());
  return `${day}-${month}-${year}, ${hours12}:${minutes} ${ampm}`;
};

export const toBookVariantDto = (variant: BookVariant): BookVariantModel => ({
  variantId: variant.variantId,
  bookId: variant.bookId,
  sku: variant.sku,
  coverType: variant.coverType,
  price: Number(variant.price ?? 0),
  available: Boolean(variant.available) && Number(variant.stockCount ?? 0) > 0,
  stockCount: Number(variant.stockCount ?? 0),
});

export const toBookDto = (book: Book): BookModel => {
  const rawVariants = Array.isArray(book.variants) ? [...book.variants] : [];
  rawVariants.sort((a, b) => (a.coverType === 'hard' ? -1 : b.coverType === 'hard' ? 1 : 0));

  const variants = rawVariants.map(toBookVariantDto);
  const hardVariant = variants.find((v) => v.coverType === 'hard');
  const paperVariant = variants.find((v) => v.coverType === 'paper');

  const hardPrice = hardVariant ? hardVariant.price : Number(book.hardPrice ?? 0);
  const paperPrice = paperVariant ? paperVariant.price : Number(book.paperPrice ?? 0);
  const hardcover = hardVariant ? hardVariant.available : Boolean(book.hardcover);
  const paperback = paperVariant ? paperVariant.available : Boolean(book.paperback);
  const available =
    variants.length > 0 ? hardcover || paperback : Boolean(book.available);

  return {
    bookId: book.bookId,
    photo: resolvePublicPhotoUrl(book.photo) ?? '',
    author: book.author,
    title: book.title,
    description: book.description,
    rating: Number(book.rating ?? 0),
    ratingCount: Number(book.ratingCount ?? 0),
    available,
    hardcover,
    paperback,
    hardPrice,
    paperPrice,
    news: Boolean(book.news),
    bestsaller: Boolean(book.bestsaller),
    date: book.date ?? '',
    genre: Array.isArray(book.genres) ? book.genres.map((g) => g.genreId) : [],
    variants,
  };
};

export const toCommentDto = (comment: Comment): CommentModel => {
  const authorName =
    comment.user?.name?.trim() || comment.author || comment.user?.email || 'Reader';
  const rawPhoto = comment.user?.photo ?? comment.photo;

  return {
    commentId: comment.commentId,
    bookId: comment.bookId,
    userId: comment.userId ?? null,
    edited: Boolean(comment.edited),
    author: authorName,
    photo: resolvePublicPhotoUrl(rawPhoto),
    text: comment.text,
    timer: comment.timer,
  };
};
