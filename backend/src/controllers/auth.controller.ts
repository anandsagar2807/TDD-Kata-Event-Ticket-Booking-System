import type { Request, Response } from 'express';
import type { Store } from '../data/store';
import { hashPassword, signToken, verifyPassword } from '../lib/auth';
import { ApiError } from '../lib/errors';
import { toUserDto } from '../lib/presenters';
import type { LoginInput, RegisterInput } from '../validators/auth.schema';

export const authController = (store: Store) => ({
  register: async (req: Request, res: Response) => {
    const { email, password, name } = req.body as RegisterInput;

    const existing = await store.users.findByEmail(email);
    if (existing) {
      throw ApiError.conflict('An account with this email already exists');
    }

    const user = await store.users.create({
      email,
      name,
      password: await hashPassword(password),
    });

    res.status(201).json({ user: toUserDto(user), token: signToken(user) });
  },

  login: async (req: Request, res: Response) => {
    const { email, password } = req.body as LoginInput;

    const user = await store.users.findByEmail(email);
    const passwordMatches = user ? await verifyPassword(password, user.password) : false;
    if (!user || !passwordMatches) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    res.json({ user: toUserDto(user), token: signToken(user) });
  },

  me: (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    res.json({ user: toUserDto(req.user) });
  },
});
