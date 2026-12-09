import { Handler } from 'express';
import { userBase } from '../../db';
import { deleteStoredFile } from '../../utils/fileStorage';
import generateError from '../../utils/generateError';
import { toUserDto } from '../../utils/userMapper';

const deletePhoto: Handler = async (req, res, next) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const currentUser = await userBase.findOne({ where: { id: req.user.id } });
    if (!currentUser) {
      throw generateError('User not found', 404);
    }

    if (currentUser.photo) {
      await deleteStoredFile(currentUser.photo);
      await userBase.update(currentUser.id, { photo: null });
    }

    const refreshedUser = await userBase.findOne({ where: { id: currentUser.id } });
    if (!refreshedUser) {
      throw generateError('User not found', 404);
    }

    return res.status(200).json({ user: toUserDto(refreshedUser) });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in deletePhoto service';
    }
    return next(err);
  }
};

export default deletePhoto;
