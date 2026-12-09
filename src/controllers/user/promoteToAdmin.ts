import { Handler } from 'express';
import { userBase } from '../../db';
import { UserRolesENUM } from '../../db/entities/User';
import { issueUserSession } from '../../services/authSession';
import generateError from '../../utils/generateError';

const promoteToAdmin: Handler = async (req, res, next) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    await userBase.update(req.user.id, { role: UserRolesENUM.admin });

    const updatedUser = await userBase.findOne({ where: { id: req.user.id } });
    if (!updatedUser) {
      throw generateError('User not found', 404);
    }

    const sessionPayload = await issueUserSession(res, updatedUser);
    return res.status(200).json(sessionPayload);
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in promoteToAdmin service';
    }
    return next(err);
  }
};

export default promoteToAdmin;
