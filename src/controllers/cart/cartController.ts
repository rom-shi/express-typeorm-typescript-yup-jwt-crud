import { Handler, Request } from 'express';
import { In } from 'typeorm';
import { bookBase, cartItemBase, userBase, variantBase } from '../../db';
import { BookVariant, CoverType } from '../../db/entities/BookVariant';
import { BookModel, CartItemDto, CartResponse } from '../../types/models';
import { toBookDto } from '../../utils/bookMapper';
import generateError from '../../utils/generateError';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isCoverType = (val: unknown): val is CoverType => val === 'hard' || val === 'paper';

const resolveVariant = async (params: {
  variantId?: string;
  bookId?: string;
  coverType?: CoverType;
}): Promise<BookVariant | null> => {
  const cleanVariantId = params.variantId?.trim();
  if (cleanVariantId && UUID_REGEX.test(cleanVariantId)) {
    const byId = await variantBase.findOne({ where: { variantId: cleanVariantId } });
    if (byId) {
      return byId;
    }
  }

  const cleanBookId = params.bookId?.trim();
  if (cleanBookId && UUID_REGEX.test(cleanBookId) && isCoverType(params.coverType)) {
    return variantBase.findOne({
      where: {
        bookId: cleanBookId,
        coverType: params.coverType,
      },
    });
  }

  return null;
};

export const syncAndBuildCartResponse = async (userId: number): Promise<CartResponse> => {
  const rows = await cartItemBase.find({
    where: { userId },
    relations: {
      variant: {
        book: {
          genres: true,
          variants: true,
        },
      },
    },
    order: { createdAt: 'ASC', id: 'ASC' },
  });

  const validRows = rows.filter(
    (row) => Boolean(row.variant) && Boolean(row.variant.book) && row.quantity > 0,
  );
  const variantIds = validRows.map((row) => row.variantId);

  await userBase.update(userId, { cartBooks: variantIds });

  if (validRows.length === 0) {
    return { items: [], variantIds: [], books: [] };
  }

  const grouped = new Map<string, CartItemDto>();
  const booksMap = new Map<string, BookModel>();

  for (const row of validRows) {
    const { book, bookId, coverType } = row.variant;
    const allBookVariants = Array.isArray(book.variants) ? book.variants : [];
    const hardSibling = allBookVariants.find((v) => v.coverType === 'hard');
    const paperSibling = allBookVariants.find((v) => v.coverType === 'paper');

    if (!booksMap.has(bookId)) {
      booksMap.set(bookId, toBookDto(book));
    }

    const existing = grouped.get(bookId) ?? {
      cartId: bookId,
      hardVariantId: hardSibling?.variantId,
      paperVariantId: paperSibling?.variantId,
      hardCoverCount: 0,
      paperCoverCount: 0,
    };

    if (coverType === 'hard') {
      existing.hardCoverCount += row.quantity;
    } else if (coverType === 'paper') {
      existing.paperCoverCount += row.quantity;
    }

    grouped.set(bookId, existing);
  }

  return {
    items: Array.from(grouped.values()),
    variantIds,
    books: Array.from(booksMap.values()),
  };
};

export const getCart: Handler = async (req, res, next) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const result = await syncAndBuildCartResponse(req.user.id);
    return res.status(200).json(result);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in getCart service';
    }
    return next(err);
  }
};

type UpsertCartItemBody = {
  variantId?: string;
  bookId?: string;
  coverType?: CoverType;
  quantity?: number;
  delta?: number;
};

export const upsertCartItem: Handler = async (
  req: Request<unknown, unknown, UpsertCartItemBody>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const variant = await resolveVariant({
      variantId: req.body.variantId,
      bookId: req.body.bookId,
      coverType: req.body.coverType,
    });

    if (!variant) {
      throw generateError('Book variant (SKU) not found', 404);
    }

    const existing = await cartItemBase.findOne({
      where: {
        userId: req.user.id,
        variantId: variant.variantId,
      },
    });

    let nextQuantity: number;
    if (typeof req.body.quantity === 'number') {
      nextQuantity = Math.floor(req.body.quantity);
    } else if (typeof req.body.delta === 'number') {
      nextQuantity = (existing?.quantity ?? 0) + Math.floor(req.body.delta);
    } else {
      nextQuantity = (existing?.quantity ?? 0) + 1;
    }

    if (nextQuantity <= 0) {
      if (existing) {
        await cartItemBase.remove(existing);
      }
      const result = await syncAndBuildCartResponse(req.user.id);
      return res.status(200).json(result);
    }

    if (!variant.available || variant.stockCount <= 0) {
      throw generateError('Selected book cover is currently out of stock', 400);
    }

    const cappedQuantity = Math.min(nextQuantity, Math.max(variant.stockCount, 1));

    if (existing) {
      existing.quantity = cappedQuantity;
      await cartItemBase.save(existing);
    } else {
      await cartItemBase.save(
        cartItemBase.create({
          userId: req.user.id,
          variantId: variant.variantId,
          quantity: cappedQuantity,
        }),
      );
    }

    const result = await syncAndBuildCartResponse(req.user.id);
    return res.status(200).json(result);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in upsertCartItem service';
    }
    return next(err);
  }
};

type RemoveCartQueryOrBody = {
  variantId?: string;
  bookId?: string;
  coverType?: CoverType;
};

export const removeCartItem: Handler = async (
  req: Request<{ variantId?: string }, unknown, RemoveCartQueryOrBody, RemoveCartQueryOrBody>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const variantId = req.params.variantId ?? req.query.variantId ?? req.body?.variantId;
    const bookId = req.query.bookId ?? req.body?.bookId;
    const coverType = req.query.coverType ?? req.body?.coverType;

    const variant = await resolveVariant({ variantId, bookId, coverType });
    if (variant) {
      await cartItemBase.delete({
        userId: req.user.id,
        variantId: variant.variantId,
      });
    }

    const result = await syncAndBuildCartResponse(req.user.id);
    return res.status(200).json(result);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in removeCartItem service';
    }
    return next(err);
  }
};

type MergeCartInputItem = {
  cartId?: string;
  bookId?: string;
  hardVariantId?: string;
  paperVariantId?: string;
  hardCoverCount?: number;
  paperCoverCount?: number;
  variantId?: string;
  coverType?: CoverType;
  quantity?: number;
};

type MergeCartBody = {
  items?: MergeCartInputItem[];
};

export const previewGuestCart: Handler = async (
  req: Request<unknown, unknown, MergeCartBody>,
  res,
  next,
) => {
  try {
    const incoming = Array.isArray(req.body.items) ? req.body.items : [];
    const orderedIds: string[] = [];
    const seen = new Set<string>();

    for (const entry of incoming) {
      const targetBookId = (entry.bookId ?? entry.cartId ?? '').trim();
      if (UUID_REGEX.test(targetBookId) && !seen.has(targetBookId)) {
        seen.add(targetBookId);
        orderedIds.push(targetBookId);
      }
    }

    if (orderedIds.length === 0) {
      return res.status(200).json({ items: [], variantIds: [], books: [] });
    }

    const foundBooks = await bookBase.find({
      where: { bookId: In(orderedIds) },
      relations: { genres: true, variants: true },
    });

    const bookById = new Map(foundBooks.map((b) => [b.bookId, b]));
    const items: CartItemDto[] = [];
    const variantIds: string[] = [];
    const books: BookModel[] = [];

    for (const entry of incoming) {
      const targetBookId = (entry.bookId ?? entry.cartId ?? '').trim();
      const book = bookById.get(targetBookId);
      if (!book) {
        continue;
      }

      const variants = Array.isArray(book.variants) ? book.variants : [];
      const hardSibling = variants.find((v) => v.coverType === 'hard');
      const paperSibling = variants.find((v) => v.coverType === 'paper');
      const hardCount = Math.max(0, Math.floor(Number(entry.hardCoverCount ?? 0)));
      const paperCount = Math.max(0, Math.floor(Number(entry.paperCoverCount ?? 0)));

      if (hardCount <= 0 && paperCount <= 0) {
        continue;
      }

      if (hardCount > 0 && hardSibling) {
        variantIds.push(hardSibling.variantId);
      }
      if (paperCount > 0 && paperSibling) {
        variantIds.push(paperSibling.variantId);
      }

      items.push({
        cartId: book.bookId,
        hardVariantId: hardSibling?.variantId,
        paperVariantId: paperSibling?.variantId,
        hardCoverCount: hardCount,
        paperCoverCount: paperCount,
      });
      books.push(toBookDto(book));
    }

    return res.status(200).json({ items, variantIds, books });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in previewGuestCart service';
    }
    return next(err);
  }
};

export const mergeCart: Handler = async (
  req: Request<unknown, unknown, MergeCartBody>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const incoming = Array.isArray(req.body.items) ? req.body.items : [];
    const additions = new Map<string, { variant: BookVariant; addQty: number }>();

    const queueAddition = async (
      lookup: { variantId?: string; bookId?: string; coverType?: CoverType },
      rawQty?: number,
    ): Promise<void> => {
      const qty = Math.floor(Number(rawQty ?? 0));
      if (!Number.isFinite(qty) || qty <= 0) {
        return;
      }
      const variant = await resolveVariant(lookup);
      if (!variant || !variant.available || variant.stockCount <= 0) {
        return;
      }
      const prev = additions.get(variant.variantId);
      additions.set(variant.variantId, {
        variant,
        addQty: (prev?.addQty ?? 0) + qty,
      });
    };

    for (const entry of incoming) {
      const targetBookId = entry.bookId ?? entry.cartId;
      if (entry.variantId || entry.coverType) {
        await queueAddition(
          {
            variantId: entry.variantId,
            bookId: targetBookId,
            coverType: entry.coverType,
          },
          entry.quantity,
        );
      } else {
        await queueAddition(
          {
            variantId: entry.hardVariantId,
            bookId: targetBookId,
            coverType: 'hard',
          },
          entry.hardCoverCount,
        );
        await queueAddition(
          {
            variantId: entry.paperVariantId,
            bookId: targetBookId,
            coverType: 'paper',
          },
          entry.paperCoverCount,
        );
      }
    }

    for (const { variant, addQty } of additions.values()) {
      const existing = await cartItemBase.findOne({
        where: {
          userId: req.user.id,
          variantId: variant.variantId,
        },
      });
      const combined = Math.min((existing?.quantity ?? 0) + addQty, Math.max(variant.stockCount, 1));
      if (existing) {
        existing.quantity = combined;
        await cartItemBase.save(existing);
      } else {
        await cartItemBase.save(
          cartItemBase.create({
            userId: req.user.id,
            variantId: variant.variantId,
            quantity: combined,
          }),
        );
      }
    }

    const result = await syncAndBuildCartResponse(req.user.id);
    return res.status(200).json(result);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in mergeCart service';
    }
    return next(err);
  }
};

export const clearCart: Handler = async (req, res, next) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    await cartItemBase.delete({ userId: req.user.id });
    await userBase.update(req.user.id, { cartBooks: [] });

    return res.status(200).json({ items: [], variantIds: [], books: [] });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in clearCart service';
    }
    return next(err);
  }
};
