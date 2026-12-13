import type { BookingWithEvent, EventRecord, UserRecord } from '../data/store';

export interface UserDto {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EventDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description: string | null;
  isPast: boolean;
  isSoldOut: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  ticketCount: number;
  totalPrice: number;
  status: string;
  bookingAt: string;
  event: EventDto;
}

export const toUserDto = (user: UserRecord): UserDto => ({
  id: user.id,
  email: user.email,
  name: user.name,
  isAdmin: user.isAdmin,
  createdAt: user.createdAt.toISOString(),
  updatedAt: user.updatedAt.toISOString(),
});

export const toEventDto = (event: EventRecord): EventDto => ({
  id: event.id,
  code: event.code,
  name: event.name,
  venue: event.venue,
  category: event.category,
  dateTime: event.dateTime.toISOString(),
  ticketPrice: Number(event.ticketPrice),
  seatsAvailable: event.seatsAvailable,
  description: event.description,
  isPast: event.dateTime.getTime() <= Date.now(),
  isSoldOut: event.seatsAvailable <= 0,
  createdAt: event.createdAt.toISOString(),
  updatedAt: event.updatedAt.toISOString(),
});

export const toBookingDto = (booking: BookingWithEvent): BookingDto => ({
  id: booking.id,
  userId: booking.userId,
  eventId: booking.eventId,
  ticketCount: booking.ticketCount,
  totalPrice: Number(booking.totalPrice),
  status: booking.status,
  bookingAt: booking.bookingAt.toISOString(),
  event: toEventDto(booking.event),
});
