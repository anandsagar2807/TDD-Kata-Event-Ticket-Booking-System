import { Router } from 'express';
import type { Store } from '../data/store';
import { authController } from '../controllers/auth.controller';
import { asyncHandler } from '../lib/asyncHandler';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { loginSchema, registerSchema } from '../validators/auth.schema';

export const authRoutes = (store: Store): Router => {
  const router = Router();
  const controller = authController(store);

  router.post('/register', validate(registerSchema), asyncHandler(controller.register));
  router.post('/login', validate(loginSchema), asyncHandler(controller.login));
  router.get('/me', authenticate(store), (req, res) => controller.me(req, res));

  return router;
};
