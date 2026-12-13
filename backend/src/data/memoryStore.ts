import { randomUUID } from 'node:crypto';
import { RecordNotFoundError, UniqueConstraintError } from '../lib/errors';
import type {
  BookingRecord,
  BookingStatus,
  BookingWithEvent,
  EventFilter,
  EventPatch,
  EventRecord,
  Page,
  Store,
  UserRecord,
} from './store';

const clone = <T>(value: T): T => structuredClone(value);

const matchesSearch = (event: EventRecord, q: string) => {
  const needle = q.toLowerCase();
  return event.name.toLowerCase().includes(needle) || event.venue.toLowerCase().includes(needle);
};

/**
 * In-memory implementation of the data layer.
 * Used by the automated test-suite (and as a zero-dependency local demo), so the
 * whole API can be exercised without a live Supabase instance.
 */
export class MemoryStore implements Store {
  readonly kind = 'memory' as const;
  private userRows: UserRecord[] = [];
  private eventRows: EventRecord[] = [];
  private bookingRows: BookingRecord[] = [];

  readonly users = {
    create: async (input: { email: string; name: string; password: string; isAdmin?: boolean }) => {
      if (this.userRows.some((u) => u.email === input.email)) {
        throw new UniqueConstraintError('email');
      }
      const now = new Date();
      const user: UserRecord = {
        id: randomUUID(),
        email: input.email,
        name: input.name,
        password: input.password,
        isAdmin: input.isAdmin ?? false,
        createdAt: now,
        updatedAt: now,
      };
      this.userRows.push(user);
      return clone(user);
    },
    findByEmail: async (email: string) => {
      const user = this.userRows.find((u) => u.email === email);
      return user ? clone(user) : null;
    },
    findById: async (id: string) => {
      const user = this.userRows.find((u) => u.id === id);
      return user ? clone(user) : null;
    },
  };

  readonly events = {
    create: async (input: Omit<EventRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (this.eventRows.some((e) => e.code === input.code)) {
        throw new UniqueConstraintError('code');
      }
      const now = new Date();
      const event: EventRecord = { ...input, id: randomUUID(), createdAt: now, updatedAt: now };
      this.eventRows.push(event);
      return clone(event);
    },
    findById: async (id: string) => {
      const event = this.eventRows.find((e) => e.id === id);
      return event ? clone(event) : null;
    },
    maxCodeSequence: async (prefix: string) => {
      return this.eventRows.reduce((max, event) => {
        if (!event.code.startsWith(prefix)) return max;
        const seq = Number.parseInt(event.code.slice(prefix.length), 10);
        return Number.isFinite(seq) && seq > max ? seq : max;
      }, 0);
    },
    search: async (filter: EventFilter): Promise<Page<EventRecord>> => {
      const now = Date.now();
      const items = this.eventRows
        .filter((event) => {
          if (filter.upcomingOnly && event.dateTime.getTime() <= now) return false;
          if (filter.q && !matchesSearch(event, filter.q)) return false;
          if (filter.category && event.category !== filter.category) return false;
          if (filter.minDate && event.dateTime.getTime() < filter.minDate.getTime()) return false;
          if (filter.maxDate && event.dateTime.getTime() > filter.maxDate.getTime()) return false;
          if (filter.minPrice !== undefined && event.ticketPrice < filter.minPrice) return false;
          if (filter.maxPrice !== undefined && event.ticketPrice > filter.maxPrice) return false;
          return true;
        })
        .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime());

      const start = (filter.page - 1) * filter.limit;
      return { total: items.length, items: items.slice(start, start + filter.limit).map(clone) };
    },
    update: async (id: string, patch: EventPatch) => {
      const event = this.eventRows.find((e) => e.id === id);
      if (!event) throw new RecordNotFoundError('Event');
      Object.assign(event, patch, { updatedAt: new Date() });
      return clone(event);
    },
    remove: async (id: string) => {
      const index = this.eventRows.findIndex((e) => e.id === id);
      if (index === -1) throw new RecordNotFoundError('Event');
      this.eventRows.splice(index, 1);
      this.bookingRows = this.bookingRows.filter((b) => b.eventId !== id);
    },
    incrementSeats: async (id: string, count: number) => {
      const event = this.eventRows.find((e) => e.id === id);
      if (!event) throw new RecordNotFoundError('Event');
      event.seatsAvailable += count;
      event.updatedAt = new Date();
      return clone(event);
    },
    reserveSeats: async (id: string, count: number) => {
      const event = this.eventRows.find((e) => e.id === id);
      if (!event || event.seatsAvailable < count) return false;
      event.seatsAvailable -= count;
      event.updatedAt = new Date();
      return true;
    },
    releaseSeats: async (id: string, count: number) => {
      const event = this.eventRows.find((e) => e.id === id);
      if (!event) return;
      event.seatsAvailable += count;
      event.updatedAt = new Date();
    },
  };


  readonly bookings = {
    create: async (input: {
      userId: string;
      eventId: string;
      ticketCount: number;
      totalPrice: number;
    }) => {
      const now = new Date();
      const booking: BookingRecord = {
        ...input,
        id: randomUUID(),
        status: 'confirmed',
        bookingAt: now,
        createdAt: now,
        updatedAt: now,
      };
      this.bookingRows.push(booking);
      return clone(booking);
    },
    findById: async (id: string): Promise<BookingWithEvent | null> => {
      const booking = this.bookingRows.find((b) => b.id === id);
      if (!booking) return null;
      const event = this.eventRows.find((e) => e.id === booking.eventId);
      return event ? { ...clone(booking), event: clone(event) } : null;
    },
    listByUser: async (userId: string): Promise<BookingWithEvent[]> => {
      return this.bookingRows
        .filter((b) => b.userId === userId)
        .sort((a, b) => b.bookingAt.getTime() - a.bookingAt.getTime())
        .map((b) => {
          const event = this.eventRows.find((e) => e.id === b.eventId);
          return event ? { ...clone(b), event: clone(event) } : null;
        })
        .filter((b): b is BookingWithEvent => b !== null);
    },
    setStatus: async (id: string, status: BookingStatus) => {
      const booking = this.bookingRows.find((b) => b.id === id);
      if (!booking) throw new RecordNotFoundError('Booking');
      booking.status = status;
      booking.updatedAt = new Date();
      return clone(booking);
    },
  };

  async transaction<T>(fn: (tx: Store) => Promise<T>): Promise<T> {
    const snapshot = clone({
      users: this.userRows,
      events: this.eventRows,
      bookings: this.bookingRows,
    });
    try {
      return await fn(this);
    } catch (error) {
      this.userRows = snapshot.users;
      this.eventRows = snapshot.events;
      this.bookingRows = snapshot.bookings;
      throw error;
    }
  }

  async disconnect() {
    // nothing to release for the in-memory store
  }

  async ping() {
    // the in-memory store is always available
  }
}
