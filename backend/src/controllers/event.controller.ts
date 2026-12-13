import type { Request, Response } from 'express';
import type { EventRecord, Store } from '../data/store';
import { UniqueConstraintError, ApiError } from '../lib/errors';
import { toEventDto } from '../lib/presenters';
import type { AddSeatsInput, CreateEventInput, SearchEventsQuery, UpdateEventInput } from '../validators/event.schema';

const CODE_ATTEMPTS = 5;

const nextEventCode = async (store: Store, dateTime: Date) => {
  const prefix = `EVT-${dateTime.getUTCFullYear()}-`;
  const sequence = (await store.events.maxCodeSequence(prefix)) + 1;
  return `${prefix}${String(sequence).padStart(3, '0')}`;
};

const ensureEventExists = async (store: Store, id: string): Promise<EventRecord> => {
  const event = await store.events.findById(id);
  if (!event) throw ApiError.notFound('Event not found');
  return event;
};

export const eventController = (store: Store) => ({
  create: async (req: Request, res: Response) => {
    const input = req.body as CreateEventInput;

    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
      const code = await nextEventCode(store, input.dateTime);
      try {
        const event = await store.events.create({
          code,
          name: input.name,
          venue: input.venue,
          category: input.category,
          dateTime: input.dateTime,
          ticketPrice: Number(input.ticketPrice),
          seatsAvailable: input.seatsAvailable,
          description: input.description ?? null,
        });
        res.status(201).json({ event: toEventDto(event) });
        return;
      } catch (error) {
        // Another request grabbed the same code -> try the next sequence number.
        if (error instanceof UniqueConstraintError && attempt < CODE_ATTEMPTS - 1) continue;
        if (error instanceof UniqueConstraintError) {
          throw ApiError.conflict('Could not allocate a unique event code, please retry');
        }
        throw error;
      }
    }
  },

  listUpcoming: async (_req: Request, res: Response) => {
    const { items, total } = await store.events.search({
      upcomingOnly: true,
      page: 1,
      limit: 100,
    });
    res.json({ events: items.map(toEventDto), total });
  },

  search: async (req: Request, res: Response) => {
    const query = req.query as unknown as SearchEventsQuery;

    const { items, total } = await store.events.search({
      q: query.q,
      category: query.category,
      minDate: query.minDate,
      maxDate: query.maxDate,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      upcomingOnly: !query.includePast,
      page: query.page,
      limit: query.limit,
    });

    res.json({
      events: items.map(toEventDto),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    });
  },

  getById: async (req: Request, res: Response) => {
    const event = await ensureEventExists(store, req.params.id as string);
    res.json({ event: toEventDto(event) });
  },

  update: async (req: Request, res: Response) => {
    const event = await ensureEventExists(store, req.params.id as string);
    const input = req.body as UpdateEventInput;

    if (input.dateTime && input.dateTime.getTime() <= Date.now()) {
      throw ApiError.badRequest('dateTime must be in the future');
    }

    const updated = await store.events.update(event.id, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
      ...(input.ticketPrice !== undefined ? { ticketPrice: Number(input.ticketPrice) } : {}),
      ...(input.seatsAvailable !== undefined ? { seatsAvailable: input.seatsAvailable } : {}),
      ...(input.description !== undefined ? { description: input.description ?? null } : {}),
    });

    res.json({ event: toEventDto(updated) });
  },

  remove: async (req: Request, res: Response) => {
    const event = await ensureEventExists(store, req.params.id as string);
    await store.events.remove(event.id);
    res.json({ message: 'Event deleted successfully', id: event.id });
  },

  addSeats: async (req: Request, res: Response) => {
    const event = await ensureEventExists(store, req.params.id as string);
    const { count } = req.body as AddSeatsInput;
    const updated = await store.events.incrementSeats(event.id, count);
    res.json({ event: toEventDto(updated) });
  },
});
