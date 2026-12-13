export type Category = 'concert' | 'conference' | 'sports' | 'theatre';
export type BookingStatus = 'confirmed' | 'cancelled';

export interface User {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description: string | null;
  isPast: boolean;
  isSoldOut: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  ticketCount: number;
  totalPrice: number;
  status: BookingStatus;
  bookingAt: string;
  event: EventItem;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface EventFilters {
  q?: string;
  category?: Category | '';
  minPrice?: number;
  maxPrice?: number;
  minDate?: string;
  maxDate?: string;
  includePast?: boolean;
  page?: number;
  limit?: number;
}

export interface EventPayload {
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description?: string | null;
}

export interface ApiFieldError {
  path: string;
  message: string;
}
