import request from 'supertest';
import jwt from 'jsonwebtoken';
import { bearer, setup, USER_PASSWORD } from './helpers';

describe('POST /api/auth/register', () => {
  const { app } = setup();

  it('creates a user, hashes the password and returns a JWT', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@test.dev', password: USER_PASSWORD });

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      email: 'alice@test.dev',
      name: 'Alice',
      isAdmin: false,
    });
    expect(response.body.user).not.toHaveProperty('password');
  });

  it('never exposes the password hash', async () => {
    const { app, store } = setup();
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Hash Me', email: 'hash@test.dev', password: USER_PASSWORD });

    const stored = await store.users.findByEmail('hash@test.dev');
    expect(stored?.password).not.toBe(USER_PASSWORD);
    expect(stored?.password).toMatch(/^\$2[aby]\$/);
  });

  it('rejects a duplicate email with 409', async () => {
    const { app } = setup();
    const payload = { name: 'Dup', email: 'dup@test.dev', password: USER_PASSWORD };
    await request(app).post('/api/auth/register').send(payload);
    const second = await request(app).post('/api/auth/register').send(payload);

    expect(second.status).toBe(409);
    expect(second.body.error.message).toMatch(/already exists/i);
  });

  it.each([
    [{ name: 'A', email: 'valid@test.dev', password: USER_PASSWORD }, 'name'],
    [{ name: 'Valid', email: 'not-an-email', password: USER_PASSWORD }, 'email'],
    [{ name: 'Valid', email: 'valid@test.dev', password: 'short' }, 'password'],
  ])('rejects invalid payload %#', async (payload, field) => {
    const { app } = setup();
    const response = await request(app).post('/api/auth/register').send(payload);

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Validation failed');
    expect(response.body.error.details[0].path).toContain(field);
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token for valid credentials', async () => {
    const { app } = setup();
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Login User', email: 'login@test.dev', password: USER_PASSWORD });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@test.dev', password: USER_PASSWORD });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('login@test.dev');

    const decoded = jwt.decode(response.body.token) as { sub: string; exp: number; iat: number };
    expect(decoded.sub).toBe(response.body.user.id);
    expect(decoded.exp - decoded.iat).toBe(24 * 60 * 60);
  });

  it('rejects a wrong password and unknown email with 401', async () => {
    const { app } = setup();
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Login User', email: 'wrong@test.dev', password: USER_PASSWORD });

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wrong@test.dev', password: 'Nope@12345' });
    const unknownUser = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@test.dev', password: USER_PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body.error.message).toBe('Invalid email or password');
  });
});

describe('GET /api/auth/me', () => {
  it('returns the profile for a valid token', async () => {
    const { app } = setup();
    const register = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Me', email: 'me@test.dev', password: USER_PASSWORD });

    const response = await request(app).get('/api/auth/me').set(bearer(register.body.token));

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('me@test.dev');
  });

  it('requires a bearer token', async () => {
    const { app } = setup();
    const missing = await request(app).get('/api/auth/me');
    const malformed = await request(app).get('/api/auth/me').set({ Authorization: 'Token abc' });
    const invalid = await request(app).get('/api/auth/me').set(bearer('not.a.real.token'));

    expect(missing.status).toBe(401);
    expect(malformed.status).toBe(401);
    expect(invalid.status).toBe(401);
    expect(invalid.body.error.message).toBe('Invalid or expired token');
  });
});
