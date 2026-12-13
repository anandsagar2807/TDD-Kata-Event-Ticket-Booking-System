import { Router } from 'express';
import type { Store } from '../data/store';
import { bookingController } from '../controllers/booking.controller';
import { asyncHandler } from '../lib/asyncHandler';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { cancelBookingSchema } from '../validators/booking.schema';

export const bookingRoutes = (store: Store): Router => {
  const router = Router();
  const controller = bookingController(store);

  router.get('/me', authenticate(store), asyncHandler(controller.myBookings));
  router.post(
    '/:id/cancel',
    authenticate(store),
    validate(cancelBookingSchema),
    asyncHandler(controller.cancel),
  );

  return router;
};
