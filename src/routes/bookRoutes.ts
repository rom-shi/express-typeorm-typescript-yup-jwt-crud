import { Router } from 'express';
import getAllBooks from '../controllers/books/getAllBooks';
import getRecommendations from '../controllers/books/getRecommendations';
import getBook from '../controllers/books/getBook';
import deleteBook from '../controllers/books/deleteBook';
import rateBook, { removeBookRating } from '../controllers/books/rateBook';
import uploadBook from '../controllers/books/uploadBooks';
import {
  deleteBookComment,
  getBookComments,
  postBookComment,
  updateBookComment,
} from '../controllers/books/comments';
import validate from '../middlewares/validation';
import { postCommentSchema, rateBookSchema, uploadBookSchema } from '../middlewares/validationShapes';
import verifyAccess from '../middlewares/verifyAccess';
import verifyPermission from '../middlewares/verifyPermission';

const bookRoutes = Router();

bookRoutes.get('/', getAllBooks);
bookRoutes.get('/recommendations', getRecommendations);
bookRoutes.post('/upload', verifyAccess, verifyPermission, validate(uploadBookSchema), uploadBook);

bookRoutes.get('/:id', getBook);
bookRoutes.delete('/:id', verifyAccess, verifyPermission, deleteBook);
bookRoutes.post('/:id/rate', verifyAccess, validate(rateBookSchema), rateBook);
bookRoutes.put('/:id/rate', verifyAccess, validate(rateBookSchema), rateBook);
bookRoutes.delete('/:id/rate', verifyAccess, removeBookRating);

bookRoutes.get('/:id/comments', getBookComments);
bookRoutes.post('/:id/comments', verifyAccess, validate(postCommentSchema), postBookComment);
bookRoutes.patch('/:id/comments/:commentId', verifyAccess, validate(postCommentSchema), updateBookComment);
bookRoutes.put('/:id/comments/:commentId', verifyAccess, validate(postCommentSchema), updateBookComment);
bookRoutes.delete('/:id/comments/:commentId', verifyAccess, deleteBookComment);

export default bookRoutes;
