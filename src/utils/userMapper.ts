import config from '../config';
import { User } from '../db/entities/User';
import { UserModel } from '../types/models';

export const resolvePublicPhotoUrl = (photo?: string | null): string | null => {
  if (!photo) {
    return null;
  }
  if (photo.startsWith('http://') || photo.startsWith('https://')) {
    return photo;
  }
  return `${config.publicBaseUrl}/static/${photo}`;
};

export const toUserDto = (user: User): UserModel => ({
  userId: user.id,
  email: user.email,
  name: user.name ?? '',
  photo: resolvePublicPhotoUrl(user.photo),
  role: user.role,
  cartBooks: Array.isArray(user.cartBooks) ? user.cartBooks : [],
  favoriteBooks: Array.isArray(user.favoriteBooks) ? user.favoriteBooks : [],
  ratedBooks: Array.isArray(user.ratedBooks) ? user.ratedBooks : [],
  userRatings:
    user.userRatings && typeof user.userRatings === 'object' && !Array.isArray(user.userRatings)
      ? user.userRatings
      : {},
  myComments: Array.isArray(user.myComments) ? user.myComments : [],
});
