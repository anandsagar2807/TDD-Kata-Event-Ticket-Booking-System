import { z } from 'zod';
import { CATEGORIES } from '../data/store';

const futureDate = z.coerce
  .date({ invalid_type_error: 'dateTime must be a valid date' })
  .refine((date) => date.getTime() > Date.now(), 'dateTime must be in the future');

const name = z.string().trim().min(3, 'Name must be at least 3 characters').max(100);
const venue = z.string().trim().min(3, 'Venue must be at least 3 characters').max(120);
const category = z.enum(CATEGORIES);
const ticketPrice = z.coerce.number().min(0, 'ticketPrice cannot be negative').max(1_000_000);
const description = z.string().trim().max(2000).nullish();

export const createEventSchema = z.object({
  body: z.object({
    name,
    venue,
    category,
    dateTime: futureDate,
    ticketPrice,
    seatsAvailable: z.coerce
      .number()
      .int('seatsAvailable must be a whole number')
      .min(1, 'At least 1 seat is required'),
    description,
  }),
});

export const updateEventSchema = z.object({
  body: z
    .object({
      name,
      venue,
      category,
      dateTime: futureDate,
      ticketPrice,
      seatsAvailable: z.coerce.number().int().min(0),
      description,
    })
    .partial()
    .refine((value) => Object.keys(value).length > 0, 'At least one field must be provided'),
});

export const addSeatsSchema = z.object({
  body: z.object({
    count: z.coerce
      .number()
      .int('count must be a whole number')
      .min(1, 'count must be at least 1')
      .max(100_000),
  }),
});

const optionalDate = z.coerce.date({ invalid_type_error: 'Must be a valid ISO date' }).optional();
const optionalPrice = z.coerce.number().min(0).optional();

export const searchEventsSchema = z
  .object({
    query: z.object({
      q: z.string().trim().min(1).optional(),
      category: z.enum(CATEGORIES).optional(),
      minDate: optionalDate,
      maxDate: optionalDate,
      minPrice: optionalPrice,
      maxPrice: optionalPrice,
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      includePast: z
        .enum(['true', 'false'])
        .transform((value) => value === 'true')
        .optional(),
    }),
  })
  .superRefine(({ query }, ctx) => {
    if (query.minDate && query.maxDate && query.minDate > query.maxDate) {
      ctx.addIssue({ code: 'custom', path: ['query', 'maxDate'], message: 'maxDate must be after minDate' });
    }
    if (query.minPrice !== undefined && query.maxPrice !== undefined && query.minPrice > query.maxPrice) {
      ctx.addIssue({ code: 'custom', path: ['query', 'maxPrice'], message: 'maxPrice must be >= minPrice' });
    }
  });

export const idParamSchema = z.object({
  params: z.object({ id: z.string().uuid('Invalid id') }),
});

export type CreateEventInput = z.infer<typeof createEventSchema>['body'];
export type UpdateEventInput = z.infer<typeof updateEventSchema>['body'];
export type AddSeatsInput = z.infer<typeof addSeatsSchema>['body'];
export type SearchEventsQuery = z.infer<typeof searchEventsSchema>['query'];

