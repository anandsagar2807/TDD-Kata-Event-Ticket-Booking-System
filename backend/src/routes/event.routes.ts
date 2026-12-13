import { Router } from 'express';
import type { Store } from '../data/store';
import { bookingController } from '../controllers/booking.controller';
import { eventController } from '../controllers/event.controller';
import { asyncHandler } from '../lib/asyncHandler';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { bookTicketsSchema } from '../validators/booking.schema';
import {
  addSeatsSchema,
  createEventSchema,
  idParamSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../validators/event.schema';

export const eventRoutes = (store: Store): Router => {
  const router = Router();
  const events = eventController(store);
  const bookings = bookingController(store);
  const auth = authenticate(store);

  // Public
  router.get('/search', validate(searchEventsSchema), asyncHandler(events.search));
  router.get('/', asyncHandler(events.listUpcoming));
  router.get('/:id', validate(idParamSchema), asyncHandler(events.getById));

  // Authenticated booking (any user)
  router.post('/:id/book', auth, validate(bookTicketsSchema), asyncHandler(bookings.book));

  // Admin only
  router.post('/', auth, requireAdmin, validate(createEventSchema), asyncHandler(events.create));
  router.put('/:id', auth, requireAdmin, validate(updateEventSchema), asyncHandler(events.update));
  router.delete('/:id', auth, requireAdmin, validate(idParamSchema), asyncHandler(events.remove));
  router.post(
    '/:id/add-seats',
    auth,
    requireAdmin,
    validate(addSeatsSchema),
    asyncHandler(events.addSeats),
  );

  return router;
};
