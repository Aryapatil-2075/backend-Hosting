import express from 'express';
import request from 'supertest';
import { createApp } from '../src/app';
import { requireAdmin, requireAuth } from '../src/middleware/authMiddleware';
import { errorHandler } from '../src/middleware/errorHandler';
import { UserModel } from '../src/models/User';
import { clearDatabase, closeTestDb, connectTestDb } from './helpers/testDb';

const app = createApp();
const alice = { name: 'Alice', email: 'alice@example.com', password: 'Alice@12345' };

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await clearDatabase();
});

afterAll(async () => {
  await closeTestDb();
});

describe('POST /api/auth/register', () => {
  it('creates a user with a hashed password and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send(alice);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: 'Alice', email: 'alice@example.com', role: 'user' });
    expect(res.body.user.passwordHash).toBeUndefined();

    const stored = await UserModel.findOne({ email: alice.email }).select('+passwordHash');
    expect(stored?.passwordHash).toBeDefined();
    expect(stored?.passwordHash).not.toBe(alice.password);
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(alice);
    const res = await request(app).post('/api/auth/register').send(alice);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('email is already registered');
  });

  it('rejects a password shorter than 8 characters with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...alice, password: 'short' });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(alice);
  });

  it('returns a token for valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: alice.email, password: alice.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('returns 401 for a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: alice.email, password: 'WrongPass1' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('invalid email or password');
  });
});

describe('requireAuth and requireAdmin', () => {
  const guarded = express();
  guarded.get('/protected', requireAuth, (_req, res) => {
    res.json({ ok: true });
  });
  guarded.get('/admin-only', requireAuth, requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  guarded.use(errorHandler);

  it('blocks requests without a token with 401', async () => {
    const res = await request(guarded).get('/protected');
    expect(res.status).toBe(401);
  });

  it('blocks non-admin users with 403', async () => {
    const register = await request(app).post('/api/auth/register').send(alice);
    const res = await request(guarded)
      .get('/admin-only')
      .set('Authorization', `Bearer ${register.body.token}`);

    expect(res.status).toBe(403);
  });
});
