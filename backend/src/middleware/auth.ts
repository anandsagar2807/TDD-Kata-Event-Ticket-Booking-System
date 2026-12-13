import type { RequestHandler } from 'express';
import type { Store } from '../data/store';
import { ApiError } from '../lib/errors';
import { verifyToken } from '../lib/auth';
import { asyncHandler } from '../lib/asyncHandler';

/** Verifies the `Authorization: Bearer <jwt>` header and loads the current user. */
export const authenticate =
  (store: Store): RequestHandler =>
  asyncHandler(async (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Please sign in to continue');
    }
    const payload = verifyToken(header.slice('Bearer '.length).trim());
    const user = await store.users.findById(String(payload.sub));
    if (!user) throw ApiError.unauthorized('The account linked to this token no longer exists');
    req.user = user;
    next();
  });

/** Must be placed after `authenticate`. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user?.isAdmin) {
    next(ApiError.forbidden('Admin access required'));
    return;
  }
  next();
};

