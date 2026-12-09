import { Handler } from 'express';
import { userBase } from '../../db';
import { toUserDto } from '../../utils/userMapper';

const getAllUsers: Handler = async (req, res, next) => {
  try {
    const id = req.query.id ? Number(req.query.id) : undefined;
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : undefined;
    const email = typeof req.query.email === 'string' ? req.query.email.trim() : undefined;

    const qb = userBase.createQueryBuilder('user').orderBy('user.id', 'ASC');

    if (id && !Number.isNaN(id)) {
      qb.andWhere('user.id = :id', { id });
    }
    if (name) {
      qb.andWhere('user.name ILIKE :name', { name: `%${name}%` });
    }
    if (email) {
      qb.andWhere('user.email ILIKE :email', { email: `%${email}%` });
    }

    const users = await qb.getMany();
    return res.status(200).json(users.map(toUserDto));
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in getAllUsers service';
    }
    return next(err);
  }
};

export default getAllUsers;
