import { describe, expect, it } from 'vitest';
import request from 'supertest';
import createApp from '../src/app.js';

const makeApp = () => createApp();

describe('LocaCar API smoke tests', () => {
  it('serves the LocaCar website at the root URL', async () => {
    const res = await request(makeApp()).get('/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.text).toContain('<title>LocaCar');
  });

  it('GET /api/health returns 200', async () => {
    const res = await request(makeApp()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('registers a new client account', async () => {
    const email = `user-register-${Date.now()}@locacar.test`;
    const res = await request(makeApp()).post('/api/auth/register').send({
      name: 'Test User',
      email,
      password: 'Password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe(email);
    expect(res.body.passwordHash).toBeUndefined();
  });

  it('logs in and sets the refresh cookie', async () => {
    const app = makeApp();
    const res = await request(app).post('/api/auth/login').send({
      email: 'client@locacar.test',
      password: 'Client123!',
    });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.user.email).toBe('client@locacar.test');
    expect(res.headers['set-cookie'][0]).toContain('refreshToken=');
  });

  it('rejects vehicles without authentication', async () => {
    const res = await request(makeApp()).get('/api/vehicles');
    expect(res.status).toBe(401);
  });

  it('lists vehicles with a valid bearer token', async () => {
    const app = makeApp();
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'client@locacar.test',
      password: 'Client123!',
    });
    expect(loginRes.status).toBe(200);
    const bearer = loginRes.body.accessToken;

    const res = await request(app).get('/api/vehicles').set('Authorization', `Bearer ${bearer}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeTruthy();
  });

  it('rate-limits login failures', async () => {
    const app = makeApp();
    let lastStatus = 200;

    for (let i = 0; i < 6; i += 1) {
      const res = await request(app).post('/api/auth/login').send({
        email: 'notfound@locacar.test',
        password: 'wrongpass',
      });
      lastStatus = res.status;
    }

    expect(lastStatus).toBe(429);
  });

  it('does not rate-limit successful authentication requests', async () => {
    const app = makeApp();
    const login = await request(app).post('/api/auth/login').send({
      email: 'client@locacar.test',
      password: 'Client123!',
    });
    expect(login.status).toBe(200);

    for (let i = 0; i < 6; i += 1) {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${login.body.accessToken}`);
      expect(res.status).toBe(200);
    }
  });

  it('refreshes an access token with cookie rotation', async () => {
    const app = makeApp();
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'client@locacar.test',
      password: 'Client123!',
    });
    expect(loginRes.status).toBe(200);
    const cookie = loginRes.headers['set-cookie'][0].split(';')[0].replace('refreshToken=', '');

    const res = await request(app).post('/api/auth/refresh').set('Cookie', [`refreshToken=${cookie}`]);
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
  });
});
