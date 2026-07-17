import request from 'supertest';
import { createApp } from '../../app.js';

describe('GET /api/v1/health', () => {
  const app = createApp();

  it('returns the standard success envelope with status ok', async () => {
    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ success: true, data: { status: 'ok' } });
    expect(typeof response.body.data.mongoConnected).toBe('boolean');
  });

  it('returns a 404 error envelope for an unknown route', async () => {
    const response = await request(app).get('/api/v1/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ success: false, error: { code: 'NOT_FOUND' } });
  });
});
