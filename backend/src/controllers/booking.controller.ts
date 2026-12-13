import type { Request, Response } from 'express';
import type { Store } from '../data/store';
import { ApiError } from '../lib/errors';
import { toBookingDto } from '../lib/presenters';

const round2 = (value: number) => Math.round(value * 100) / 100;

export const bookingController = (store: Store) => ({
  book: async (req: Request, res: Response) => {
    const user = req.user!;
    const eventId = String(req.params.id);
    const { ticketCount } = req.body as { ticketCount: number };

    const event = await store.events.findById(eventId);
    if (!event) throw ApiError.notFound('Event not found');
    if (event.dateTime.getTime() <= Date.now()) {
      throw ApiError.badRequest('This event has already started and can no longer be booked');
    }
    if (event.seatsAvailable < ticketCount) {
      throw ApiError.badRequest(
        event.seatsAvailable === 0
          ? 'This event is sold out'
          : `Only ${event.seatsAvailable} seat(s) left for this event`,
      );
    }

    const totalPrice = round2(Number(event.ticketPrice) * ticketCount);

    const booking = await store.transaction(async (tx) => {
      const reserved = await tx.events.reserveSeats(event.id, ticketCount);
      if (!reserved) throw ApiError.badRequest('Not enough seats available for this event');
      return tx.bookings.create({
        userId: user.id,
        eventId: event.id,
        ticketCount,
        totalPrice,
      });
    });

    res.status(201).json({
      booking: toBookingDto({ ...booking, event: { ...event, seatsAvailable: event.seatsAvailable - ticketCount } }),
    });
  },

  myBookings: async (req: Request, res: Response) => {
    const bookings = await store.bookings.listByUser(req.user!.id);
    res.json({ bookings: bookings.map(toBookingDto) });
  },

  cancel: async (req: Request, res: Response) => {
    const user = req.user!;
    const bookingId = String(req.params.id);

    const booking = await store.bookings.findById(bookingId);
    if (!booking) throw ApiError.notFound('Booking not found');
    if (booking.userId !== user.id) {
      throw ApiError.forbidden('You can only cancel your own bookings');
    }
    if (booking.status === 'cancelled') {
      throw ApiError.badRequest('This booking has already been cancelled');
    }
    if (booking.event.dateTime.getTime() <= Date.now()) {
      throw ApiError.badRequest('You cannot cancel a booking after the event has started');
    }

    const cancelled = await store.transaction(async (tx) => {
      const updated = await tx.bookings.setStatus(booking.id, 'cancelled');
      await tx.events.releaseSeats(booking.eventId, booking.ticketCount);
      return updated;
    });

    res.json({
      booking: toBookingDto({
        ...cancelled,
        event: {
          ...booking.event,
          seatsAvailable: booking.event.seatsAvailable + booking.ticketCount,
        },
      }),
    });
  },
});
