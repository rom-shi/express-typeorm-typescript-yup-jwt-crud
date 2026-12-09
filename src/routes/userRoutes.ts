import { Router } from 'express';
import changePassword from '../controllers/user/changePassword';
import deletePhoto from '../controllers/user/deletePhoto';
import editUser from '../controllers/user/editUser';
import {
  getFavoriteBooks,
  removeFavoriteBook,
  toggleFavoriteBook,
} from '../controllers/user/favorites';
import getAllUsers from '../controllers/user/getAllUsers';
import getUser from '../controllers/user/getUser';
import promoteToAdmin from '../controllers/user/promoteToAdmin';
import removeUser from '../controllers/user/removeUser';
import uploadPhoto from '../controllers/user/uploadPhoto';
import logoutUser from '../controllers/auth/logoutUser';
import refreshToken from '../controllers/auth/refreshToken';
import validate from '../middlewares/validation';
import {
  changePasswordSchema,
  editUserSchema,
  getAllUsersSchema,
  removeUserSchema,
  toggleFavoriteSchema,
  uploadPhotoSchema,
} from '../middlewares/validationShapes';
import verifyAccess from '../middlewares/verifyAccess';
import verifyPermission from '../middlewares/verifyPermission';

const userRoutes = Router();

// Session aliases (used by frontend hooks /users/refresh and /users/logout)
userRoutes.get('/refresh', refreshToken);
userRoutes.post('/refresh', refreshToken);
userRoutes.get('/logout', logoutUser);
userRoutes.post('/logout', logoutUser);

// Current user profile
userRoutes.get('/', verifyAccess, getUser);
userRoutes.get('/me', verifyAccess, getUser);

// Profile editing & password change
userRoutes.put('/edit', verifyAccess, validate(editUserSchema), editUser);
userRoutes.patch('/', verifyAccess, validate(editUserSchema), editUser);
userRoutes.put('/password', verifyAccess, validate(changePasswordSchema), changePassword);
userRoutes.post('/promote-admin', verifyAccess, promoteToAdmin);

// Profile photo upload & removal
userRoutes.put('/uploadphoto', verifyAccess, validate(uploadPhotoSchema), uploadPhoto);
userRoutes.delete('/photo', verifyAccess, deletePhoto);

// User favorite books
userRoutes.get('/favorites', verifyAccess, getFavoriteBooks);
userRoutes.post('/favorites', verifyAccess, validate(toggleFavoriteSchema), toggleFavoriteBook);
userRoutes.delete('/favorites/:bookId', verifyAccess, removeFavoriteBook);

// Admin user listing
userRoutes.get('/all', verifyAccess, verifyPermission, validate(getAllUsersSchema), getAllUsers);

// Account deletion (self-delete or admin delete of another user)
userRoutes.delete('/', verifyAccess, validate(removeUserSchema), removeUser);
userRoutes.delete('/me', verifyAccess, removeUser);
userRoutes.delete('/remove', verifyAccess, validate(removeUserSchema), removeUser);
userRoutes.delete('/:id', verifyAccess, removeUser);

export default userRoutes;
