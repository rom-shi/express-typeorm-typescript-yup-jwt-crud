import { Router } from 'express';
import uploadGenre from '../controllers/genres/uploadGenre';
import getAllGenres from '../controllers/genres/getAllGenres';
import verifyAccess from '../middlewares/verifyAccess';
import verifyPermission from '../middlewares/verifyPermission';

const genreRoutes = Router();

genreRoutes.get('/', getAllGenres);
genreRoutes.post('/', verifyAccess, verifyPermission, uploadGenre);

export default genreRoutes;
