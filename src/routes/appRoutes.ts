import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import authRoutes from './authRoutes';
import userRoutes from './userRoutes';
import bookRoutes from './bookRoutes';
import genreRoutes from './genreRoutes';
import cartRoutes from './cartRoutes';
import { openApiSpec } from '../docs/openapi';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

router.get('/docs.json', (_req, res) => {
  res.status(200).json(openApiSpec);
});

router.use(
  '/docs',
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, {
    customSiteTitle: 'B-Room API Docs',
    swaggerOptions: {
      persistAuthorization: true,
    },
  }),
);

router.use('/auth', authRoutes);
router.use('/user', userRoutes);
router.use('/users', userRoutes);
router.use('/books', bookRoutes);
router.use('/genres', genreRoutes);
router.use('/cart', cartRoutes);

export default router;
