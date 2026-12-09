import { Handler, Request } from 'express';
import { userBase } from '../../db';
import { deleteStoredFile, saveBase64Avatar } from '../../utils/fileStorage';
import generateError from '../../utils/generateError';
import { toUserDto } from '../../utils/userMapper';

type UploadPhotoBody = {
  file: string;
};

const uploadPhoto: Handler = async (
  req: Request<unknown, unknown, UploadPhotoBody>,
  res,
  next,
) => {
  try {
    if (!req.user) {
      throw generateError('Authentication required', 401);
    }

    const { file } = req.body;
    if (typeof file !== 'string' || !file.trim()) {
      throw generateError('Image data URL is required', 400);
    }

    const currentUser = await userBase.findOne({ where: { id: req.user.id } });
    if (!currentUser) {
      throw generateError('User not found', 404);
    }

    const newFileName = await saveBase64Avatar(file);

    await userBase.update(currentUser.id, {
      photo: newFileName,
    });

    if (currentUser.photo) {
      await deleteStoredFile(currentUser.photo);
    }

    const refreshedUser = await userBase.findOne({ where: { id: currentUser.id } });
    if (!refreshedUser) {
      throw generateError('User not found', 404);
    }

    return res.status(200).json({ user: toUserDto(refreshedUser) });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in uploadPhoto service';
    }
    return next(err);
  }
};

export default uploadPhoto;
