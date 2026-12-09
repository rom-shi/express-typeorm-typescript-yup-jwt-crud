import { Handler, Request } from 'express';
import { userBase } from '../../db';
import { issueUserSession } from '../../services/authSession';
import generateError from '../../utils/generateError';
import { hashPassword, verifyPassword } from '../../utils/password';

type ChangePasswordBody = {
  password: string;
  newPassword: string;
};

const changePassword: Handler = async (
  req: Request<unknown, unknown, ChangePasswordBody>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const { password, newPassword } = req.body;

    const currentUser = await userBase
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id: req.user.id })
      .getOne();

    if (!currentUser) {
      throw generateError('User not found', 404);
    }

    const isPasswordCorrect = await verifyPassword(password, currentUser.password);
    if (!isPasswordCorrect) {
      throw generateError('Wrong current password', 400);
    }

    const hashedPassword = await hashPassword(newPassword);
    await userBase.update(currentUser.id, {
      password: hashedPassword,
      tokenVersion: currentUser.tokenVersion + 1,
    });

    const updatedUser = await userBase.findOne({ where: { id: currentUser.id } });
    if (!updatedUser) {
      throw generateError('User not found', 404);
    }

    const payload = await issueUserSession(res, updatedUser);
    return res.status(200).json(payload);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in changePassword service';
    }
    return next(err);
  }
};

export default changePassword;
