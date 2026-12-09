import { Handler, Request } from 'express';
import generateError from '../../utils/generateError';
import { hashPassword } from '../../utils/password';
import { userBase } from '../../db';
import { issueUserSession } from '../../services/authSession';
import { UserRolesENUM } from '../../types/models';

type RegisterBody = {
  email: string;
  password: string;
  name?: string;
};

const registerUser: Handler = async (
  req: Request<unknown, unknown, RegisterBody>,
  res,
  next,
) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const name = req.body.name?.trim() ?? '';
    const { password } = req.body;

    const existingUser = await userBase
      .createQueryBuilder('user')
      .where('LOWER(user.email) = :email', { email })
      .getOne();

    if (existingUser) {
      throw generateError('User with this email already exists', 409);
    }

    const hashedPassword = await hashPassword(password);

    const newUser = await userBase.save(
      userBase.create({
        email,
        name,
        password: hashedPassword,
        role: UserRolesENUM.user,
      }),
    );

    const payload = await issueUserSession(res, newUser);

    return res.status(201).json(payload);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in registerUser service';
    }
    return next(err);
  }
};

export default registerUser;
