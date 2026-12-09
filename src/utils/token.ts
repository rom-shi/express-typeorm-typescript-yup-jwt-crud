import jwt, { SignOptions } from 'jsonwebtoken';
import config from '../config';
import { UserRolesENUM } from '../types/models';

export interface AccessTokenPayload {
  id: number;
  role: UserRolesENUM;
  tokenVersion: number;
}

export interface RefreshTokenPayload {
  id: number;
  tokenVersion: number;
}

export const signAccessToken = (payload: AccessTokenPayload): string => {
  const options: SignOptions = {
    expiresIn: config.auth.accessTokenExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, config.auth.accessTokenSecret, options);
};

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  return jwt.verify(token, config.auth.accessTokenSecret) as AccessTokenPayload;
};

export const signRefreshToken = (payload: RefreshTokenPayload): string => {
  const options: SignOptions = {
    expiresIn: config.auth.refreshTokenExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, config.auth.refreshTokenSecret, options);
};

export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  return jwt.verify(token, config.auth.refreshTokenSecret) as RefreshTokenPayload;
};
