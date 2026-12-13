import request from 'supertest';
import type { Express } from 'express';
import { bearer, createAdmin, createEvent, futureIso, registerUser, setup } from './helpers';

const book = (app: Express, token: string, eventId: string, ticketCount: number) =>
  request(app).post(`/api/events/${eventId}/book`).set(bearer(token)).send({ ticketCount });

describe('POST /api/events/:id/book', () => {
  it('creates a booking and atomically deducts seats', async () => {
    const { app, store } = setup();
    const { token: adminToken } = await createAdmin(store, app);
    const event = await createEvent(app, adminToken, { ticketPrice: 49.99, seatsAvailable: 10 });
    const { token } = await registerUser(app);

    const response = await book(app, token, event.id, 3);

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      eventId: event.id,
      ticketCount: 3,
      totalPrice: 149.97,
      status: 'confirmed',
    });
    expect(response.body.booking.event.seatsAvailable).toBe(7);

    const refreshed = await store.events.findById(event.id);
    expect(refreshed?.seatsAvailable).toBe(7);
  });

  it('requires authentication', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    const event = await createEvent(app, token);

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .send({ ticketCount: 1 });

    expect(response.status).toBe(401);
  });

  it('rejects invalid ticket counts', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    const event = await createEvent(app, token, { seatsAvailable: 5 });
    const { token: userToken } = await registerUser(app);

    const zero = await book(app, userToken, event.id, 0);
    const tooMany = await book(app, userToken, event.id, 6);

    expect(zero.status).toBe(400);
    expect(tooMany.status).toBe(400);
    expect(tooMany.body.error.message).toBe('Only 5 seat(s) left for this event');
  });

  it('rejects unknown and already started events', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    const { token: userToken } = await registerUser(app);
    const pastEvent = await store.events.create({
      code: 'EVT-1999-002',
      name: 'Yesterday Show',
      venue: 'Old Hall',
      category: 'concert',
      dateTime: new Date(Date.now() - 3_600_000),
      ticketPrice: 30,
      seatsAvailable: 10,
      description: null,
    });

    const past = await book(app, userToken, pastEvent.id, 1);
    const missing = await book(app, userToken, '22222222-2222-4222-8222-222222222222', 1);

    expect(past.status).toBe(400);
    expect(past.body.error.message).toMatch(/already started/i);
    expect(missing.status).toBe(404);
  });

  it('reports sold out events', async () => {
    const { app, store } = setup();
    const { token } = await createAdmin(store, app);
    const event = await createEvent(app, token, { seatsAvailable: 1 });
    const first = await registerUser(app);
    const second = await registerUser(app);

    await book(app, first.token, event.id, 1);
    const soldOut = await book(app, second.token, event.id, 1);

    expect(soldOut.status).toBe(400);
    expect(soldOut.body.error.message).toBe('This event is sold out');
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the current user bookings', async () => {
    const { app, store } = setup();
    const { token: adminToken } = await createAdmin(store, app);
    const event = await createEvent(app, adminToken);
    const alice = await registerUser(app);
    const bob = await registerUser(app);

    await book(app, alice.token, event.id, 2);
    await book(app, bob.token, event.id, 1);

    const aliceBookings = await request(app).get('/api/bookings/me').set(bearer(alice.token));
    const bobBookings = await request(app).get('/api/bookings/me').set(bearer(bob.token));

    expect(aliceBookings.status).toBe(200);
    expect(aliceBookings.body.bookings).toHaveLength(1);
    expect(aliceBookings.body.bookings[0].ticketCount).toBe(2);
    expect(aliceBookings.body.bookings[0].event.name).toBe(event.name);
    expect(bobBookings.body.bookings).toHaveLength(1);
    expect(bobBookings.body.bookings[0].ticketCount).toBe(1);
  });
});
