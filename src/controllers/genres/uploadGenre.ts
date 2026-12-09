import { Handler, Request } from 'express';
import generateError from '../../utils/generateError';
import { genreBase } from '../../db';

type UploadGenreBody = {
  genre?: string;
};

const uploadGenre: Handler = async (
  req: Request<unknown, unknown, UploadGenreBody>,
  res,
  next,
) => {
  try {
    const genre = req.body.genre?.trim();
    if (!genre) {
      throw generateError('Genre name is required', 400);
    }

    const existingGenre = await genreBase.findOne({ where: { genre } });
    if (existingGenre) {
      throw generateError('This genre already exists', 409);
    }

    const newGenre = await genreBase.save(genreBase.create({ genre }));
    return res.status(201).json({
      genreId: newGenre.genreId,
      genre: newGenre.genre,
      countBooks: 0,
    });
  } catch (e) {
    const err = e as Error & { text?: string };
    if (!err.text) {
      err.text = 'Error in uploadGenre service';
    }
    return next(err);
  }
};

export default uploadGenre;
