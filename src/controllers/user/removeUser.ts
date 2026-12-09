import { Handler, Request } from 'express';
import { userBase } from '../../db';
import { User } from '../../db/entities/User';
import { UserRolesENUM } from '../../types/models';
import { clearRefreshTokenCookie } from '../../utils/cookies';
import { deleteStoredFile } from '../../utils/fileStorage';
import generateError from '../../utils/generateError';

type RemoveUserBody = {
  email?: string;
  userId?: number;
};

type RemoveUserParams = {
  id?: string;
};

const removeUser: Handler = async (
  req: Request<RemoveUserParams, unknown, RemoveUserBody>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const paramId = req.params.id ? Number(req.params.id) : undefined;
    if (req.params.id && (!paramId || Number.isNaN(paramId))) {
      throw generateError('Invalid user id parameter', 400);
    }

    const targetId = paramId ?? req.body?.userId;
    const targetEmail = req.body?.email?.trim().toLowerCase();

    let targetUser: User | null = null;

    if (targetId !== undefined) {
      targetUser = await userBase.findOne({ where: { id: targetId } });
    } else if (targetEmail) {
      targetUser = await userBase
        .createQueryBuilder('user')
        .where('LOWER(user.email) = :email', { email: targetEmail })
        .getOne();
    } else {
      // Self-deletion when no target is explicitly specified
      targetUser = await userBase.findOne({ where: { id: req.user.id } });
    }

    if (!targetUser) {
      throw generateError('User not found', 404);
    }

    const isSelfDelete = targetUser.id === req.user.id;
    if (!isSelfDelete && req.user.role !== UserRolesENUM.admin) {
      throw generateError('Only Admin can remove other users', 403);
    }

    if (targetUser.photo) {
      await deleteStoredFile(targetUser.photo);
    }

    await userBase.delete({ id: targetUser.id });

    if (isSelfDelete) {
      clearRefreshTokenCookie(res);
    }

    return res.status(200).json({
      message: isSelfDelete
        ? 'Your account has been deleted'
        : `User ${targetUser.email} has been removed`,
      deletedUserId: targetUser.id,
    });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in removeUser service';
    }
    return next(err);
  }
};

export default removeUser;
