import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../../app.js';
import { connectToDatabase, disconnectFromDatabase } from '../../database/mongoose.js';
import { hashPassword } from './password.js';
import { UserModel } from './users.model.js';

const getSetCookies = (response: request.Response): string[] => {
  const raw: unknown = response.headers['set-cookie'];
  return Array.isArray(raw) ? raw : [];
};

describe('auth + role-based access (integration)', () => {
  const app = createApp();
  const suffix = randomUUID();
  const password = 'password123';
  const candidateEmail = `candidate-${suffix}@example.com`;
  const adminEmail = `admin-${suffix}@example.com`;
  const interviewerEmail = `interviewer-${suffix}@example.com`;

  let candidateCookie = '';
  let candidateRefreshCookie = '';
  let adminCookie = '';
  let interviewerId = '';

  beforeAll(async () => {
    await connectToDatabase();
    await UserModel.create({
      name: 'Test Admin',
      email: adminEmail,
      passwordHash: await hashPassword(password),
      role: 'admin',
    });
  });

  afterAll(async () => {
    await UserModel.deleteMany({ email: { $regex: suffix } });
    await disconnectFromDatabase();
  });

  it('registers a new candidate and sets both the accessToken and refreshToken cookies', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test Candidate', email: candidateEmail, password });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      success: true,
      data: { role: 'candidate', email: candidateEmail },
    });
    expect(response.body.data.passwordHash).toBeUndefined();
    const cookies = getSetCookies(response);
    expect(cookies.some((cookie: string) => cookie.startsWith('accessToken='))).toBe(true);
    expect(cookies.some((cookie: string) => cookie.startsWith('refreshToken='))).toBe(true);
  });

  it('rejects a duplicate registration with 409', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test Candidate', email: candidateEmail, password });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
  });

  it('rejects registration with a weak password (validation)', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'X', email: `weak-${suffix}@example.com`, password: 'short' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('logs in with correct credentials', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: candidateEmail, password });

    expect(response.status).toBe(200);
    const cookies = getSetCookies(response);
    candidateCookie = cookies.find((cookie: string) => cookie.startsWith('accessToken=')) ?? '';
    candidateRefreshCookie =
      cookies.find((cookie: string) => cookie.startsWith('refreshToken=')) ?? '';
    expect(candidateCookie).toContain('accessToken=');
    expect(candidateRefreshCookie).toContain('refreshToken=');
  });

  it('rejects login with the wrong password', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: candidateEmail, password: 'wrong-password' });

    expect(response.status).toBe(401);
  });

  it('rejects GET /users/me without a cookie', async () => {
    const response = await request(app).get('/api/v1/users/me');
    expect(response.status).toBe(401);
  });

  it('returns the current user for GET /users/me with a valid cookie', async () => {
    const response = await request(app).get('/api/v1/users/me').set('Cookie', candidateCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.email).toBe(candidateEmail);
  });

  it('rejects POST /auth/refresh with no refresh-token cookie', async () => {
    const response = await request(app).post('/api/v1/auth/refresh');
    expect(response.status).toBe(401);
  });

  it('exchanges a valid refresh token for a new, rotated pair, retiring the old one', async () => {
    const preRotationRefreshCookie = candidateRefreshCookie;

    const response = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', preRotationRefreshCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.email).toBe(candidateEmail);
    const cookies = getSetCookies(response);
    const newAccessCookie = cookies.find((cookie: string) => cookie.startsWith('accessToken='));
    const newRefreshCookie = cookies.find((cookie: string) => cookie.startsWith('refreshToken='));
    expect(newAccessCookie).toBeDefined();
    expect(newRefreshCookie).toBeDefined();
    expect(newRefreshCookie).not.toBe(preRotationRefreshCookie);

    // The new access token works for authenticated requests going forward...
    const meResponse = await request(app).get('/api/v1/users/me').set('Cookie', newAccessCookie!);
    expect(meResponse.status).toBe(200);

    // ...while the pre-rotation refresh token is now spent and cannot be reused.
    const replayResponse = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', preRotationRefreshCookie);
    expect(replayResponse.status).toBe(401);

    candidateCookie = newAccessCookie!;
    candidateRefreshCookie = newRefreshCookie!;
  });

  it('forbids a candidate from listing users', async () => {
    const response = await request(app).get('/api/v1/users').set('Cookie', candidateCookie);
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('allows an admin to list users', async () => {
    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password });
    const cookies = getSetCookies(loginResponse);
    adminCookie = cookies.find((cookie: string) => cookie.startsWith('accessToken=')) ?? '';

    const response = await request(app).get('/api/v1/users').set('Cookie', adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.meta).toMatchObject({ page: 1, limit: 10 });
  });

  it('allows an admin to create an interviewer account', async () => {
    const response = await request(app).post('/api/v1/users').set('Cookie', adminCookie).send({
      name: 'Test Interviewer',
      email: interviewerEmail,
      password,
      role: 'interviewer',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.role).toBe('interviewer');
    interviewerId = response.body.data.id;
  });

  it('allows an admin to deactivate a user', async () => {
    const response = await request(app)
      .patch(`/api/v1/users/${interviewerId}`)
      .set('Cookie', adminCookie)
      .send({ isActive: false });

    expect(response.status).toBe(200);
    expect(response.body.data.isActive).toBe(false);
  });

  it('returns 400 for a malformed user id', async () => {
    const response = await request(app)
      .patch('/api/v1/users/not-an-object-id')
      .set('Cookie', adminCookie)
      .send({ isActive: false });

    expect(response.status).toBe(400);
  });

  it('returns 404 for a well-formed but nonexistent user id', async () => {
    const response = await request(app)
      .patch('/api/v1/users/64b6f0f0f0f0f0f0f0f0f0f0')
      .set('Cookie', adminCookie)
      .send({ isActive: false });

    expect(response.status).toBe(404);
  });

  it('clears both cookies on logout and revokes the refresh token server-side', async () => {
    const response = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', [candidateCookie, candidateRefreshCookie]);

    expect(response.status).toBe(200);
    const cookies = getSetCookies(response);
    expect(cookies.some((cookie: string) => /accessToken=;/.test(cookie))).toBe(true);
    expect(cookies.some((cookie: string) => /refreshToken=;/.test(cookie))).toBe(true);

    // The refresh token that was live at logout time must no longer be exchangeable.
    const refreshAfterLogout = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', candidateRefreshCookie);
    expect(refreshAfterLogout.status).toBe(401);
  });
});
