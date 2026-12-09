import { Router } from 'express';
import registerUser from '../controllers/auth/registerUser';
import loginUser from '../controllers/auth/loginUser';
import logoutUser from '../controllers/auth/logoutUser';
import refreshToken from '../controllers/auth/refreshToken';
import { authRateLimiter } from '../middlewares/rateLimiters';
import validate from '../middlewares/validation';
import { loginUserSchema, registerUserSchema } from '../middlewares/validationShapes';

const authRoutes = Router();

authRoutes.post('/register', authRateLimiter, validate(registerUserSchema), registerUser);
authRoutes.post('/login', authRateLimiter, validate(loginUserSchema), loginUser);
authRoutes.post('/logout', logoutUser);
authRoutes.get('/logout', logoutUser);
authRoutes.post('/refresh', refreshToken);
authRoutes.get('/refresh', refreshToken);

export default authRoutes;
