import { z } from 'zod';

export const bookTicketsSchema = z.object({
  params: z.object({ id: z.string().uuid('Invalid event id') }),
  body: z.object({
    ticketCount: z.coerce
      .number({ invalid_type_error: 'ticketCount is required' })
      .int('ticketCount must be a whole number')
      .min(1, 'ticketCount must be at least 1')
      .max(100, 'You cannot book more than 100 tickets at once'),
  }),
});

export const cancelBookingSchema = z.object({
  params: z.object({ id: z.string().uuid('Invalid booking id') }),
});
