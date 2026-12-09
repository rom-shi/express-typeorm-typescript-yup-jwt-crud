import { Handler, Request } from 'express';
import { userBase } from '../../db';
import { User } from '../../db/entities/User';
import { issueUserSession } from '../../services/authSession';
import generateError from '../../utils/generateError';
import { hashPassword, verifyPassword } from '../../utils/password';
import { toUserDto } from '../../utils/userMapper';

type EditUserBody = {
  name?: string;
  email?: string;
  password?: string;
  newPassword?: string;
};

const editUser: Handler = async (
  req: Request<unknown, unknown, EditUserBody>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const { name, email, password, newPassword } = req.body;

    const currentUser = await userBase
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id: req.user.id })
      .getOne();

    if (!currentUser) {
      throw generateError('User not found', 404);
    }

    const updates: Partial<User> = {};

    if (name !== undefined) {
      updates.name = name.trim();
    }

    if (email !== undefined) {
      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail !== currentUser.email.toLowerCase()) {
        const emailOwner = await userBase
          .createQueryBuilder('user')
          .where('LOWER(user.email) = :email', { email: normalizedEmail })
          .getOne();

        if (emailOwner && emailOwner.id !== currentUser.id) {
          throw generateError('This email is already in use', 409);
        }
        updates.email = normalizedEmail;
      }
    }

    const hasOldPassword = Boolean(password && password.length > 0);
    const hasNewPassword = Boolean(newPassword && newPassword.length > 0);

    if (hasOldPassword !== hasNewPassword) {
      throw generateError(
        'Both current password and new password are required to change password',
        400,
      );
    }

    let passwordChanged = false;
    if (hasOldPassword && hasNewPassword && password && newPassword) {
      const isPasswordCorrect = await verifyPassword(password, currentUser.password);
      if (!isPasswordCorrect) {
        throw generateError('Wrong current password', 400);
      }

      updates.password = await hashPassword(newPassword);
      updates.tokenVersion = currentUser.tokenVersion + 1;
      passwordChanged = true;
    }

    if (Object.keys(updates).length > 0) {
      await userBase.update(currentUser.id, updates);
    }

    const updatedUser = await userBase.findOne({ where: { id: currentUser.id } });
    if (!updatedUser) {
      throw generateError('User not found after update', 404);
    }

    if (passwordChanged) {
      const sessionPayload = await issueUserSession(res, updatedUser);
      return res.status(200).json(sessionPayload);
    }

    return res.status(200).json({ user: toUserDto(updatedUser) });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in editUser service';
    }
    return next(err);
  }
};

export default editUser;
