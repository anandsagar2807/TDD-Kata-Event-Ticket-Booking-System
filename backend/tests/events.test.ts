import { UniqueConstraintError } from '../src/lib/errors';
import request from 'supertest';
import {
  bearer,
  createAdmin,
  createEvent,
  futureIso,
  registerUser,
  setup,
  validEvent,
} from './helpers';

describe('POST /api/events', () => {
  it('lets an admin create an event with a generated code', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);

    const response = await request(app).post('/api/events').set(bearer(token)).send(validEvent());

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      name: 'Midnight Concert',
      venue: 'Grand Arena',
      category: 'concert',
      ticketPrice: 50,
      seatsAvailable: 20,
      isSoldOut: false,
      isPast: false,
    });
    expect(response.body.event.code).toMatch(/^EVT-\d{4}-001$/);
  });

  it('increments the event code sequence and is unique', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);

    const first = await createEvent(app, token);
    const second = await createEvent(app, token, { name: 'Second Show' });

    expect(first.code).toMatch(/-001$/);
    expect(second.code).toMatch(/-002$/);
    expect(second.code).not.toBe(first.code);
  });

  it('rejects unauthenticated and non-admin users', async () => {
    const { app } = setup();
    const anonymous = await request(app).post('/api/events').send(validEvent());
    const user = await registerUser(app);
    const forbidden = await request(app).post('/api/events').set(bearer(user.token)).send(validEvent());

    expect(anonymous.status).toBe(401);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.message).toMatch(/admin/i);
  });

  it.each([
    [{ name: 'ab' }, 'name'],
    [{ venue: 'x' }, 'venue'],
    [{ category: 'operetta' }, 'category'],
    [{ dateTime: new Date(Date.now() - 86_400_000).toISOString() }, 'dateTime'],
    [{ ticketPrice: -5 }, 'ticketPrice'],
    [{ seatsAvailable: 0 }, 'seatsAvailable'],
  ])('validates business rules for %#', async (overrides, field) => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);

    const response = await request(app)
      .post('/api/events')
      .set(bearer(token))
      .send(validEvent(overrides));

    expect(response.status).toBe(400);
    expect(response.body.error.details.some((d: { path: string }) => d.path.includes(field))).toBe(true);
  });
});

describe('GET /api/events', () => {
  it('returns upcoming events only', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    await createEvent(app, token, { name: 'Upcoming Show' });
    await store.events.create({
      code: 'EVT-1999-001',
      name: 'Past Show',
      venue: 'Old Hall',
      category: 'theatre',
      dateTime: new Date(Date.now() - 86_400_000),
      ticketPrice: 10,
      seatsAvailable: 5,
      description: null,
    });

    const response = await request(app).get('/api/events');

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].name).toBe('Upcoming Show');
    expect(response.body.total).toBe(1);
  });

  it('returns a single event and 404 for unknown ids', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    const event = await createEvent(app, token);

    const found = await request(app).get(`/api/events/${event.id}`);
    const missing = await request(app).get('/api/events/11111111-1111-4111-8111-111111111111');
    const invalid = await request(app).get('/api/events/not-a-uuid');

    expect(found.status).toBe(200);
    expect(found.body.event.id).toBe(event.id);
    expect(missing.status).toBe(404);
    expect(invalid.status).toBe(400);
  });
});

describe('PUT /api/events/:id', () => {
  it('updates allowed fields', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    const event = await createEvent(app, token);

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(token))
      .send({ name: 'Renamed Show', ticketPrice: 75.5, dateTime: futureIso(3) });

    expect(response.status).toBe(200);
    expect(response.body.event.name).toBe('Renamed Show');
    expect(response.body.event.ticketPrice).toBe(75.5);
    expect(response.body.event.code).toBe(event.code);
  });

  it('rejects past dates, empty payloads and non-admin users', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    const event = await createEvent(app, token);
    const user = await registerUser(app);

    const past = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(token))
      .send({ dateTime: new Date(Date.now() - 1000).toISOString() });
    const empty = await request(app).put(`/api/events/${event.id}`).set(bearer(token)).send({});
    const forbidden = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(user.token))
      .send({ name: 'Hacked' });

    expect(past.status).toBe(400);
    expect(empty.status).toBe(400);
    expect(forbidden.status).toBe(403);
  });
});

describe('POST /api/events/:id/add-seats and DELETE', () => {
  it('adds seats atomically', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    const event = await createEvent(app, token, { seatsAvailable: 5 });

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(bearer(token))
      .send({ count: 15 });
    const invalid = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(bearer(token))
      .send({ count: 0 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(20);
    expect(invalid.status).toBe(400);
  });

  it('deletes an event and 404s afterwards', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    const event = await createEvent(app, token);

    const removed = await request(app).delete(`/api/events/${event.id}`).set(bearer(token));
    const again = await request(app).delete(`/api/events/${event.id}`).set(bearer(token));

    expect(removed.status).toBe(200);
    expect(removed.body.id).toBe(event.id);
    expect(again.status).toBe(404);
  });
});

describe('event code generation collisions', () => {
  it('retries with the next sequence when a code is already taken', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    const originalCreate = store.events.create.bind(store.events);
    let attempts = 0;

    store.events.create = async (input) => {
      attempts += 1;
      if (attempts === 1) throw new UniqueConstraintError('code');
      return originalCreate(input);
    };

    const response = await request(app).post('/api/events').set(bearer(token)).send(validEvent());

    expect(response.status).toBe(201);
    expect(attempts).toBe(2);
    expect(response.body.event.code).toMatch(/-001$/);
  });

  it('returns 409 when a unique code cannot be allocated', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    store.events.create = async () => {
      throw new UniqueConstraintError('code');
    };

    const response = await request(app).post('/api/events').set(bearer(token)).send(validEvent());

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/unique event code/i);
  });
});
