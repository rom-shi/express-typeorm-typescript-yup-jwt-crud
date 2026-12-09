import { Handler, Request } from 'express';
import { bookBase, commentBase } from '../../db';
import { UserRolesENUM } from '../../types/models';
import generateError from '../../utils/generateError';
import { formatCommentTimer, toCommentDto } from '../../utils/bookMapper';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const getBookComments: Handler = async (
  req: Request<{ id?: string }>,
  res,
  next,
) => {
  try {
    const bookId = req.params.id?.trim();
    if (!bookId || !UUID_REGEX.test(bookId)) {
      throw generateError('Invalid book id', 400);
    }

    const comments = await commentBase.find({
      where: { bookId },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });

    return res.status(200).json(comments.map(toCommentDto));
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in getBookComments service';
    }
    return next(err);
  }
};

export const postBookComment: Handler = async (
  req: Request<{ id?: string }, unknown, { text: string }>,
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

    const text = req.body.text?.trim();
    if (!text) {
      throw generateError('Comment text cannot be empty', 400);
    }

    const book = await bookBase.findOne({ where: { bookId } });
    if (!book) {
      throw generateError('Book not found', 404);
    }

    const authorName = req.user.name?.trim() || req.user.email.split('@')[0];

    const created = await commentBase.save(
      commentBase.create({
        bookId,
        userId: req.user.id,
        author: authorName,
        photo: req.user.photo,
        text,
        timer: formatCommentTimer(new Date()),
        edited: false,
      }),
    );

    const fullComment = await commentBase.findOne({
      where: { commentId: created.commentId },
      relations: { user: true },
    });

    return res.status(201).json(toCommentDto(fullComment ?? created));
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in postBookComment service';
    }
    return next(err);
  }
};

export const updateBookComment: Handler = async (
  req: Request<{ id?: string; commentId?: string }, unknown, { text: string }>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const bookId = req.params.id?.trim();
    const commentId = req.params.commentId?.trim();
    if (!bookId || !UUID_REGEX.test(bookId) || !commentId || !UUID_REGEX.test(commentId)) {
      throw generateError('Invalid book or comment id', 400);
    }

    const text = req.body.text?.trim();
    if (!text) {
      throw generateError('Comment text cannot be empty', 400);
    }

    const comment = await commentBase.findOne({
      where: { commentId, bookId },
      relations: { user: true },
    });
    if (!comment) {
      throw generateError('Comment not found', 404);
    }

    const isOwner = comment.userId != null && comment.userId === req.user.id;
    const isAdmin = req.user.role === UserRolesENUM.admin;
    if (!isOwner && !isAdmin) {
      throw generateError('You can only edit your own comments', 403);
    }

    comment.text = text;
    comment.edited = true;
    await commentBase.save(comment);

    return res.status(200).json(toCommentDto(comment));
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in updateBookComment service';
    }
    return next(err);
  }
};

export const deleteBookComment: Handler = async (
  req: Request<{ id?: string; commentId?: string }>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const bookId = req.params.id?.trim();
    const commentId = req.params.commentId?.trim();
    if (!bookId || !UUID_REGEX.test(bookId) || !commentId || !UUID_REGEX.test(commentId)) {
      throw generateError('Invalid book or comment id', 400);
    }

    const comment = await commentBase.findOne({
      where: { commentId, bookId },
    });
    if (!comment) {
      throw generateError('Comment not found', 404);
    }

    const isOwner = comment.userId != null && comment.userId === req.user.id;
    const isAdmin = req.user.role === UserRolesENUM.admin;
    if (!isOwner && !isAdmin) {
      throw generateError('You can only delete your own comments', 403);
    }

    await commentBase.remove(comment);

    return res.status(200).json({
      commentId,
      message: 'Comment deleted',
    });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in deleteBookComment service';
    }
    return next(err);
  }
};
