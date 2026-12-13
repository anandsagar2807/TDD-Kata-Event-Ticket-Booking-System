import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../src/app';
import { MemoryStore } from '../src/data/memoryStore';
import { hashPassword } from '../src/lib/auth';
import type { Store } from '../src/data/store';

export const ADMIN_PASSWORD = 'Admin@12345';
export const USER_PASSWORD = 'Password@123';

export const setup = () => {
  const store = new MemoryStore();
  const app = createApp(store);
  return { store, app };
};

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export const futureIso = (daysAhead = 7, hoursAhead = 0) =>
  new Date(Date.now() + daysAhead * 86_400_000 + hoursAhead * 3_600_000).toISOString();

export const registerUser = async (
  app: Express,
  overrides: Partial<{ email: string; name: string; password: string }> = {},
) => {
  const payload = {
    name: 'Jane Doe',
    email: overrides.email ?? `jane${Math.random().toString(36).slice(2, 8)}@test.dev`,
    password: overrides.password ?? USER_PASSWORD,
    ...overrides,
  };
  const response = await request(app).post('/api/auth/register').send(payload);
  if (response.status !== 201) {
    throw new Error(`registerUser failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return { token: response.body.token as string, user: response.body.user, credentials: payload };
};

export const createAdmin = async (store: Store, app: Express) => {
  await store.users.create({
    name: 'Admin',
    email: 'admin@test.dev',
    password: await hashPassword(ADMIN_PASSWORD),
    isAdmin: true,
  });
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@test.dev', password: ADMIN_PASSWORD });
  if (response.status !== 200) {
    throw new Error(`createAdmin failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return { token: response.body.token as string, user: response.body.user };
};

export const validEvent = (overrides: Record<string, unknown> = {}) => ({
  name: 'Midnight Concert',
  venue: 'Grand Arena',
  category: 'concert',
  dateTime: futureIso(10),
  ticketPrice: 50,
  seatsAvailable: 20,
  description: 'An unforgettable night',
  ...overrides,
});

export const createEvent = async (app: Express, token: string, overrides: Record<string, unknown> = {}) => {
  const response = await request(app)
    .post('/api/events')
    .set(bearer(token))
    .send(validEvent(overrides));
  if (response.status !== 201) {
    throw new Error(`createEvent failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.event;
};
