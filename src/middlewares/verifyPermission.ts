import { Handler } from 'express';
import generateError from '../utils/generateError';
import { UserRolesENUM } from '../types/models';

const verifyPermission: Handler = async (req, _res, next) => {
  try {
    const user = req.user;

    if (!user) {
      throw generateError('Authentication required', 401);
    }

    if (user.role !== UserRolesENUM.admin) {
      throw generateError('Admin permissions required', 403);
    }

    return next();
  } catch (e) {
    return next(e);
  }
};

export default verifyPermission;
