export enum UserRolesENUM {
  user = 'user',
  admin = 'admin',
}

export type CoverType = 'hard' | 'paper';

export type BookVariantModel = {
  variantId: string;
  bookId: string;
  sku: string;
  coverType: CoverType;
  price: number;
  available: boolean;
  stockCount: number;
};

export type CartItemDto = {
  cartId: string;
  hardVariantId?: string;
  paperVariantId?: string;
  hardCoverCount: number;
  paperCoverCount: number;
};

export type CartResponse = {
  items: CartItemDto[];
  variantIds: string[];
  books: BookModel[];
};

/**
 * Matches b-room-react-ts/src/models/user.ts
 */
export type UserModel = {
  userId: number;
  email: string;
  name: string;
  photo: string | null;
  role: UserRolesENUM;
  cartBooks: string[];
  favoriteBooks: string[];
  ratedBooks: string[];
  userRatings?: Record<string, number>;
  myComments: number[];
};

/**
 * Matches b-room-react-ts/src/models/book.ts
 */
export type BookModel = {
  author: string;
  available: boolean;
  bestsaller: boolean;
  bookId: string;
  date: string;
  description: string;
  genre: string[];
  hardcover: boolean;
  hardPrice: number;
  news: boolean;
  paperback: boolean;
  paperPrice: number;
  photo: string;
  rating: number;
  ratingCount: number;
  title: string;
  variants?: BookVariantModel[];
};

/**
 * Matches b-room-react-ts/src/models/genre.ts
 */
export type GenreModel = {
  countBooks?: number;
  genre: string;
  genreId: string;
};

/**
 * Matches b-room-react-ts/src/models/comment.ts
 */
export type CommentModel = {
  author: string | undefined;
  bookId: string;
  commentId: string;
  userId?: number | null;
  edited?: boolean;
  photo: string | null | undefined;
  text: string;
  timer: string;
};

export type AuthUserResponse = {
  user: UserModel;
  accessToken: string;
};

export type UserProfileResponse = {
  user: UserModel;
  accessToken?: string;
};
