import User from './entities/User';
import Book from './entities/Book';
import BookVariant from './entities/BookVariant';
import BookRating from './entities/BookRating';
import CartItem from './entities/CartItem';
import UserFavorite from './entities/UserFavorite';
import Genre from './entities/Genre';
import Comment from './entities/Comment';
import { AppDataSource } from './data-source';

export const userBase = AppDataSource.getRepository(User);
export const bookBase = AppDataSource.getRepository(Book);
export const variantBase = AppDataSource.getRepository(BookVariant);
export const bookRatingBase = AppDataSource.getRepository(BookRating);
export const cartItemBase = AppDataSource.getRepository(CartItem);
export const userFavoriteBase = AppDataSource.getRepository(UserFavorite);
export const genreBase = AppDataSource.getRepository(Genre);
export const commentBase = AppDataSource.getRepository(Comment);
