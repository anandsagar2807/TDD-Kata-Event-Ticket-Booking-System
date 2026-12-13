import request from 'supertest';
import { setup } from './helpers';

describe('app bootstrap', () => {
  it('exposes a health check', async () => {
    const { app } = setup();
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', storage: 'in-memory' });
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const { app } = setup();
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body.error.message).toContain('/api/does-not-exist');
  });
});
