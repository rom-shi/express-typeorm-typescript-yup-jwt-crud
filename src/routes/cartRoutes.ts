import { Router } from 'express';
import {
  clearCart,
  getCart,
  mergeCart,
  previewGuestCart,
  removeCartItem,
  upsertCartItem,
} from '../controllers/cart/cartController';
import validate from '../middlewares/validation';
import { mergeCartSchema, upsertCartItemSchema } from '../middlewares/validationShapes';
import verifyAccess from '../middlewares/verifyAccess';

const cartRoutes = Router();

cartRoutes.post('/guest', validate(mergeCartSchema), previewGuestCart);

cartRoutes.use(verifyAccess);

cartRoutes.get('/', getCart);
cartRoutes.put('/item', validate(upsertCartItemSchema), upsertCartItem);
cartRoutes.post('/merge', validate(mergeCartSchema), mergeCart);
cartRoutes.delete('/item/:variantId', removeCartItem);
cartRoutes.delete('/item', removeCartItem);
cartRoutes.delete('/', clearCart);

export default cartRoutes;
