import request from 'supertest';
import { createAdmin, createEvent, futureIso, setup } from './helpers';

const seedEvents = async () => {
  const ctx = setup();
  const { token } = await createAdmin(ctx.store, ctx.app);
  await createEvent(ctx.app, token, {
    name: 'Jazz Evening',
    venue: 'Blue Note Hall',
    category: 'concert',
    ticketPrice: 40,
    dateTime: futureIso(5),
  });
  await createEvent(ctx.app, token, {
    name: 'Tech Summit',
    venue: 'Convention Centre',
    category: 'conference',
    ticketPrice: 200,
    dateTime: futureIso(15),
  });
  await createEvent(ctx.app, token, {
    name: 'Championship Final',
    venue: 'City Stadium',
    category: 'sports',
    ticketPrice: 90,
    dateTime: futureIso(25),
  });
  return ctx;
};

describe('GET /api/events/search', () => {
  it('returns all upcoming events with default pagination', async () => {
    const { app } = await seedEvents();
    const response = await request(app).get('/api/events/search');

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(3);
    expect(response.body.pagination).toEqual({ page: 1, limit: 10, total: 3, totalPages: 1 });
  });

  it('filters by free-text query on name and venue', async () => {
    const { app } = await seedEvents();
    const byName = await request(app).get('/api/events/search').query({ q: 'jazz' });
    const byVenue = await request(app).get('/api/events/search').query({ q: 'stadium' });
    const none = await request(app).get('/api/events/search').query({ q: 'opera' });

    expect(byName.body.events.map((e: { name: string }) => e.name)).toEqual(['Jazz Evening']);
    expect(byVenue.body.events.map((e: { name: string }) => e.name)).toEqual(['Championship Final']);
    expect(none.body.events).toHaveLength(0);
    expect(none.body.pagination.total).toBe(0);
  });

  it('filters by category, price range and date range', async () => {
    const { app } = await seedEvents();
    const category = await request(app).get('/api/events/search').query({ category: 'conference' });
    const price = await request(app).get('/api/events/search').query({ minPrice: 50, maxPrice: 150 });
    const date = await request(app)
      .get('/api/events/search')
      .query({ minDate: futureIso(10), maxDate: futureIso(20) });

    expect(category.body.events).toHaveLength(1);
    expect(price.body.events.map((e: { name: string }) => e.name)).toEqual(['Championship Final']);
    expect(date.body.events.map((e: { name: string }) => e.name)).toEqual(['Tech Summit']);
  });

  it('paginates results', async () => {
    const { app } = await seedEvents();
    const page1 = await request(app).get('/api/events/search').query({ page: 1, limit: 2 });
    const page2 = await request(app).get('/api/events/search').query({ page: 2, limit: 2 });

    expect(page1.body.events).toHaveLength(2);
    expect(page2.body.events).toHaveLength(1);
    expect(page1.body.pagination.totalPages).toBe(2);
    expect(page1.body.events[0].name).toBe('Jazz Evening');
    expect(page2.body.events[0].name).toBe('Championship Final');
  });

  it('excludes past events unless includePast=true', async () => {
    const { app, store } = await seedEvents();
    await store.events.create({
      code: 'EVT-2000-001',
      name: 'Archived Show',
      venue: 'Old Hall',
      category: 'theatre',
      dateTime: new Date(Date.now() - 86_400_000),
      ticketPrice: 20,
      seatsAvailable: 10,
      description: null,
    });

    const upcoming = await request(app).get('/api/events/search');
    const withPast = await request(app).get('/api/events/search').query({ includePast: 'true' });

    expect(upcoming.body.events).toHaveLength(3);
    expect(withPast.body.events).toHaveLength(4);
  });

  it('validates range parameters', async () => {
    const { app } = await seedEvents();
    const prices = await request(app).get('/api/events/search').query({ minPrice: 100, maxPrice: 10 });
    const dates = await request(app)
      .get('/api/events/search')
      .query({ minDate: futureIso(20), maxDate: futureIso(1) });
    const limit = await request(app).get('/api/events/search').query({ limit: 500 });

    expect(prices.status).toBe(400);
    expect(dates.status).toBe(400);
    expect(limit.status).toBe(400);
  });
});
