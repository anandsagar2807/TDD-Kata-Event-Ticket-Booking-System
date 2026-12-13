import request from 'supertest';
import { bearer, createAdmin, createEvent, registerUser, setup } from './helpers';

describe('POST /api/bookings/:id/cancel', () => {
  const arrange = async () => {
    const ctx = setup();
    const { token: adminToken } = await createAdmin(ctx.store, ctx.app);
    const event = await createEvent(ctx.app, adminToken, { seatsAvailable: 10 });
    const owner = await registerUser(ctx.app);
    const stranger = await registerUser(ctx.app);

    const booked = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(owner.token))
      .send({ ticketCount: 4 });

    return { ...ctx, event, owner, stranger, booking: booked.body.booking };
  };

  it('cancels a booking and returns the seats', async () => {
    const { app, store, event, owner, booking } = await arrange();

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set(bearer(owner.token));

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe('cancelled');
    expect(response.body.booking.event.seatsAvailable).toBe(10);
    expect((await store.events.findById(event.id))?.seatsAvailable).toBe(10);
  });

  it('prevents cancelling twice', async () => {
    const { app, owner, booking } = await arrange();
    await request(app).post(`/api/bookings/${booking.id}/cancel`).set(bearer(owner.token));
    const second = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set(bearer(owner.token));

    expect(second.status).toBe(400);
    expect(second.body.error.message).toMatch(/already been cancelled/i);
  });

  it('forbids cancelling someone else\'s booking', async () => {
    const { app, stranger, booking } = await arrange();

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set(bearer(stranger.token));

    expect(response.status).toBe(403);
  });

  it('rejects cancellation once the event has started', async () => {
    const { app, store, event, owner, booking } = await arrange();
    await store.events.update(event.id, { dateTime: new Date(Date.now() - 3_600_000) });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set(bearer(owner.token));

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/after the event has started/i);
  });

  it('validates the booking id, existence and authentication', async () => {
    const { app, owner } = await arrange();

    const anonymous = await request(app).post('/api/bookings/11111111-1111-4111-8111-111111111111/cancel');
    const invalid = await request(app).post('/api/bookings/nope/cancel').set(bearer(owner.token));
    const missing = await request(app)
      .post('/api/bookings/33333333-3333-4333-8333-333333333333/cancel')
      .set(bearer(owner.token));

    expect(anonymous.status).toBe(401);
    expect(invalid.status).toBe(400);
    expect(missing.status).toBe(404);
  });

  it('keeps other bookings intact when one is cancelled', async () => {
    const { app, owner, event } = await arrange();
    const second = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(owner.token))
      .send({ ticketCount: 1 });

    await request(app).post(`/api/bookings/${second.body.booking.id}/cancel`).set(bearer(owner.token));
    const mine = await request(app).get('/api/bookings/me').set(bearer(owner.token));
    const statuses = mine.body.bookings.map((b: { status: string }) => b.status).sort();

    expect(statuses).toEqual(['cancelled', 'confirmed']);
  });

  it('allows re-booking returned seats for another user', async () => {
    const { app, owner, stranger, event, booking } = await arrange();
    await request(app).post(`/api/bookings/${booking.id}/cancel`).set(bearer(owner.token));

    const rebook = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(bearer(stranger.token))
      .send({ ticketCount: 6 });

    expect(rebook.status).toBe(201);
    expect(rebook.body.booking.event.seatsAvailable).toBe(4);
  });
});
