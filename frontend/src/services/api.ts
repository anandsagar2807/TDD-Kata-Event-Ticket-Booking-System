import { api } from './client';
import type {
  Booking,
  EventFilters,
  EventItem,
  EventPayload,
  Pagination,
  User,
} from './types';

const toParams = (filters: EventFilters) =>
  Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  );

export const authApi = {
  register: async (payload: { name: string; email: string; password: string }) =>
    (await api.post<{ user: User; token: string }>('/auth/register', payload)).data,
  login: async (payload: { email: string; password: string }) =>
    (await api.post<{ user: User; token: string }>('/auth/login', payload)).data,
  me: async () => (await api.get<{ user: User }>('/auth/me')).data.user,
};

export const eventsApi = {
  list: async () =>
    (await api.get<{ events: EventItem[]; total: number }>('/events')).data.events,
  search: async (filters: EventFilters) =>
    (await api.get<{ events: EventItem[]; pagination: Pagination }>('/events/search', {
      params: toParams(filters),
    })).data,
  getById: async (id: string) => (await api.get<{ event: EventItem }>(`/events/${id}`)).data.event,
  create: async (payload: EventPayload) =>
    (await api.post<{ event: EventItem }>('/events', payload)).data.event,
  update: async (id: string, payload: Partial<EventPayload>) =>
    (await api.put<{ event: EventItem }>(`/events/${id}`, payload)).data.event,
  remove: async (id: string) => (await api.delete<{ id: string }>(`/events/${id}`)).data.id,
  addSeats: async (id: string, count: number) =>
    (await api.post<{ event: EventItem }>(`/events/${id}/add-seats`, { count })).data.event,
};

export const bookingsApi = {
  mine: async () => (await api.get<{ bookings: Booking[] }>('/bookings/me')).data.bookings,
  book: async (eventId: string, ticketCount: number) =>
    (await api.post<{ booking: Booking }>(`/events/${eventId}/book`, { ticketCount })).data.booking,
  cancel: async (bookingId: string) =>
    (await api.post<{ booking: Booking }>(`/bookings/${bookingId}/cancel`)).data.booking,
};
