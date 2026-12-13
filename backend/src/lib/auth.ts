import type { JwtPayload } from 'jsonwebtoken';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { ApiError } from './errors';

export interface TokenPayload extends JwtPayload {
  sub: string;
  email: string;
  isAdmin: boolean;
}

export const hashPassword = (plain: string): Promise<string> =>
  bcrypt.hash(plain, env.NODE_ENV === 'production' ? Math.max(10, env.BCRYPT_ROUNDS) : env.BCRYPT_ROUNDS);

export const verifyPassword = (plain: string, hash: string): Promise<boolean> => bcrypt.compare(plain, hash);

export function signToken(user: { id: string; email: string; isAdmin: boolean }): string {
  return jwt.sign(
    { sub: user.id, email: user.email, isAdmin: user.isAdmin },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN } as jwt.SignOptions,
  );
}

export function verifyToken(token: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded === 'string' || !decoded.sub) {
      throw new Error('Malformed token payload');
    }
    return decoded as TokenPayload;
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }
}
