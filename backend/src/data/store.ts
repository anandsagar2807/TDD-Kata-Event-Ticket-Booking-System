export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const;

export type Category = (typeof CATEGORIES)[number];
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface UserRecord {
  id: string;
  email: string;
  password: string;
  name: string;
  isAdmin: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventRecord {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  ticketCount: number;
  totalPrice: number;
  status: BookingStatus;
  bookingAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type BookingWithEvent = BookingRecord & { event: EventRecord };

export interface EventFilter {
  q?: string;
  category?: Category;
  minDate?: Date;
  maxDate?: Date;
  minPrice?: number;
  maxPrice?: number;
  upcomingOnly: boolean;
  page: number;
  limit: number;
}

export interface Page<T> {
  items: T[];
  total: number;
}

export type EventPatch = Partial<
  Pick<
    EventRecord,
    'name' | 'venue' | 'category' | 'dateTime' | 'ticketPrice' | 'seatsAvailable' | 'description'
  >
>;

export interface Store {
  /** Identifies which implementation is active (useful for health checks). */
  readonly kind: 'memory' | 'supabase';
  users: {
    create(input: { email: string; name: string; password: string; isAdmin?: boolean }): Promise<UserRecord>;
    findByEmail(email: string): Promise<UserRecord | null>;
    findById(id: string): Promise<UserRecord | null>;
  };
  events: {
    create(input: Omit<EventRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<EventRecord>;
    findById(id: string): Promise<EventRecord | null>;
    maxCodeSequence(prefix: string): Promise<number>;
    search(filter: EventFilter): Promise<Page<EventRecord>>;
    update(id: string, patch: EventPatch): Promise<EventRecord>;
    remove(id: string): Promise<void>;
    /** Atomically add seats. */
    incrementSeats(id: string, count: number): Promise<EventRecord>;
    /** Atomically decrement seats, returns false when there is not enough availability. */
    reserveSeats(id: string, count: number): Promise<boolean>;
    releaseSeats(id: string, count: number): Promise<void>;
  };
  bookings: {
    create(input: {
      userId: string;
      eventId: string;
      ticketCount: number;
      totalPrice: number;
    }): Promise<BookingRecord>;
    findById(id: string): Promise<BookingWithEvent | null>;
    listByUser(userId: string): Promise<BookingWithEvent[]>;
    setStatus(id: string, status: BookingStatus): Promise<BookingRecord>;
  };
  /** Runs `fn` inside a database transaction (or an in-memory snapshot for tests). */
  transaction<T>(fn: (tx: Store) => Promise<T>): Promise<T>;
  /** Verifies connectivity (used at boot to fail fast / fall back to demo mode). */
  ping(): Promise<void>;
  disconnect(): Promise<void>;
}
