import type { Booking as PrismaBooking, Event as PrismaEvent, Prisma, PrismaClient, User as PrismaUser } from '@prisma/client';
import { getPrismaClient } from '../lib/prisma';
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

type Db = PrismaClient | Prisma.TransactionClient;

const toUserRecord = (user: PrismaUser): UserRecord => ({ ...user });
const toEventRecord = (event: PrismaEvent): EventRecord => ({
  ...event,
  ticketPrice: Number(event.ticketPrice),
});
const toBookingRecord = (booking: PrismaBooking): BookingRecord => ({
  ...booking,
  totalPrice: Number(booking.totalPrice),
});

const uniqueField = (error: unknown): string => {
  const target = (error as { meta?: { target?: string[] | string } }).meta?.target;
  if (Array.isArray(target)) return target.join(', ');
  return typeof target === 'string' ? target : 'value';
};

const isPrismaError = (error: unknown, code: string) => (error as { code?: string })?.code === code;

/** Supabase/PostgreSQL implementation of the data layer (Prisma ORM). */
export class PrismaStore implements Store {
  readonly kind = 'supabase' as const;

  constructor(private readonly db: Db = getPrismaClient()) {}

  readonly users = {
    create: async (input: { email: string; name: string; password: string; isAdmin?: boolean }) => {
      try {
        return toUserRecord(await this.db.user.create({ data: input }));
      } catch (error) {
        if (isPrismaError(error, 'P2002')) throw new UniqueConstraintError(uniqueField(error));
        throw error;
      }
    },
    findByEmail: async (email: string) => {
      const user = await this.db.user.findUnique({ where: { email } });
      return user ? toUserRecord(user) : null;
    },
    findById: async (id: string) => {
      const user = await this.db.user.findUnique({ where: { id } });
      return user ? toUserRecord(user) : null;
    },
  };

  readonly events = {
    create: async (input: Omit<EventRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      try {
        const event = await this.db.event.create({
          data: {
            code: input.code,
            name: input.name,
            venue: input.venue,
            category: input.category,
            dateTime: input.dateTime,
            ticketPrice: input.ticketPrice,
            seatsAvailable: input.seatsAvailable,
            description: input.description,
          },
        });
        return toEventRecord(event);
      } catch (error) {
        if (isPrismaError(error, 'P2002')) throw new UniqueConstraintError(uniqueField(error));
        throw error;
      }
    },
    findById: async (id: string) => {
      const event = await this.db.event.findUnique({ where: { id } });
      return event ? toEventRecord(event) : null;
    },
    maxCodeSequence: async (prefix: string) => {
      const latest = await this.db.event.findFirst({
        where: { code: { startsWith: prefix } },
        orderBy: { code: 'desc' },
      });
      if (!latest) return 0;
      const seq = Number.parseInt(latest.code.slice(prefix.length), 10);
      return Number.isFinite(seq) ? seq : 0;
    },
    search: async (filter: EventFilter): Promise<Page<EventRecord>> => {
      const dateTime: Prisma.DateTimeFilter = {};
      if (filter.upcomingOnly) dateTime.gte = new Date();
      if (filter.minDate && (!dateTime.gte || filter.minDate > dateTime.gte)) dateTime.gte = filter.minDate;
      if (filter.maxDate) dateTime.lte = filter.maxDate;

      const where: Prisma.EventWhereInput = {
        dateTime,
        category: filter.category,
        ticketPrice: {
          gte: filter.minPrice,
          lte: filter.maxPrice,
        },
        ...(filter.q
          ? {
              OR: [
                { name: { contains: filter.q, mode: 'insensitive' } },
                { venue: { contains: filter.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      };

      const [items, total] = await (this.db as PrismaClient).$transaction([
        this.db.event.findMany({
          where,
          orderBy: { dateTime: 'asc' },
          skip: (filter.page - 1) * filter.limit,
          take: filter.limit,
        }),
        this.db.event.count({ where }),
      ]);

      return { items: items.map(toEventRecord), total };
    },
    update: async (id: string, patch: EventPatch) => {
      try {
        return toEventRecord(await this.db.event.update({ where: { id }, data: patch }));
      } catch (error) {
        if (isPrismaError(error, 'P2025')) throw new RecordNotFoundError('Event');
        throw error;
      }
    },
    remove: async (id: string) => {
      try {
        await this.db.event.delete({ where: { id } });
      } catch (error) {
        if (isPrismaError(error, 'P2025')) throw new RecordNotFoundError('Event');
        throw error;
      }
    },
    incrementSeats: async (id: string, count: number) => {
      try {
        return toEventRecord(
          await this.db.event.update({
            where: { id },
            data: { seatsAvailable: { increment: count } },
          }),
        );
      } catch (error) {
        if (isPrismaError(error, 'P2025')) throw new RecordNotFoundError('Event');
        throw error;
      }
    },
    reserveSeats: async (id: string, count: number) => {
      const result = await this.db.event.updateMany({
        where: { id, seatsAvailable: { gte: count } },
        data: { seatsAvailable: { decrement: count } },
      });
      return result.count === 1;
    },
    releaseSeats: async (id: string, count: number) => {
      await this.db.event
        .update({ where: { id }, data: { seatsAvailable: { increment: count } } })
        .catch(() => undefined);
    },
  };

  readonly bookings = {
    create: async (input: {
      userId: string;
      eventId: string;
      ticketCount: number;
      totalPrice: number;
    }) => {
      const booking = await this.db.booking.create({ data: input });
      return toBookingRecord(booking);
    },
    findById: async (id: string): Promise<BookingWithEvent | null> => {
      const booking = await this.db.booking.findUnique({ where: { id }, include: { event: true } });
      return booking ? { ...toBookingRecord(booking), event: toEventRecord(booking.event) } : null;
    },
    listByUser: async (userId: string): Promise<BookingWithEvent[]> => {
      const bookings = await this.db.booking.findMany({
        where: { userId },
        include: { event: true },
        orderBy: { bookingAt: 'desc' },
      });
      return bookings.map((booking) => ({
        ...toBookingRecord(booking),
        event: toEventRecord(booking.event),
      }));
    },
    setStatus: async (id: string, status: BookingStatus) => {
      try {
        return toBookingRecord(await this.db.booking.update({ where: { id }, data: { status } }));
      } catch (error) {
        if (isPrismaError(error, 'P2025')) throw new RecordNotFoundError('Booking');
        throw error;
      }
    },
  };

  async transaction<T>(fn: (tx: Store) => Promise<T>): Promise<T> {
    const client = this.db as PrismaClient;
    if (typeof client.$transaction !== 'function') return fn(this);
    return client.$transaction((tx) => fn(new PrismaStore(tx)));
  }

  async ping() {
    await this.db.$queryRaw`select 1`;
  }

  async disconnect() {
    if (typeof (this.db as PrismaClient).$disconnect === 'function') {
      await (this.db as PrismaClient).$disconnect();
    }
  }
}

