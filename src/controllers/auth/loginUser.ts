import { Handler, Request } from 'express';
import generateError from '../../utils/generateError';
import { verifyPassword } from '../../utils/password';
import { userBase } from '../../db';
import { issueUserSession } from '../../services/authSession';

type LoginBody = {
  email: string;
  password: string;
};

const loginUser: Handler = async (
  req: Request<unknown, unknown, LoginBody>,
  res,
  next,
) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const user = await userBase
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('LOWER(user.email) = :email', { email })
      .getOne();

    if (!user) {
      throw generateError('Invalid email or password', 401);
    }

    const isPasswordCorrect = await verifyPassword(password, user.password);
    if (!isPasswordCorrect) {
      throw generateError('Invalid email or password', 401);
    }

    const payload = await issueUserSession(res, user);

    return res.status(200).json(payload);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in loginUser service';
    }
    return next(err);
  }
};

export default loginUser;
