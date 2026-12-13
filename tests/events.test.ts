import request from 'supertest';
import { createApp } from '../src/app';
import { authHeader, createEventDoc, daysFromNow, Session, userSession } from './helpers/fixtures';
import { clearDatabase, closeTestDb, connectTestDb } from './helpers/testDb';

const app = createApp();
let admin: Session;
let user: Session;

const eventBody = () => ({
  eventCode: 'CON-001',
  name: 'Night Lights',
  venue: 'Mumbai Arena',
  category: 'concert',
  date: daysFromNow(10).toISOString(),
  price: 1500,
  seatsAvailable: 100,
});

beforeAll(async () => {
  await connectTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

beforeEach(async () => {
  await clearDatabase();
  admin = await userSession(app, 'admin@example.com', 'admin');
  user = await userSession(app, 'user@example.com');
});

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const res = await request(app).post('/api/events').set(authHeader(admin)).send(eventBody());
    expect(res.status).toBe(201);
    expect(res.body.eventCode).toBe('CON-001');
  });

  it('returns 403 for a non-admin user', async () => {
    const res = await request(app).post('/api/events').set(authHeader(user)).send(eventBody());
    expect(res.status).toBe(403);
  });

  it('rejects a duplicate event code with 409', async () => {
    await request(app).post('/api/events').set(authHeader(admin)).send(eventBody());
    const res = await request(app).post('/api/events').set(authHeader(admin)).send(eventBody());

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('event code already exists');
  });

  it('rejects missing fields with 400', async () => {
    const res = await request(app).post('/api/events').set(authHeader(admin)).send({ name: 'Only a name' });
    expect(res.status).toBe(400);
  });
});

describe('PUT and DELETE /api/events/:id', () => {
  it('updates an event and rejects a code used by another event', async () => {
    const first = await createEventDoc({ eventCode: 'AAA-1' });
    await createEventDoc({ eventCode: 'BBB-2' });

    const ok = await request(app).put(`/api/events/${first.id}`).set(authHeader(admin)).send({ price: 900 });
    expect(ok.status).toBe(200);
    expect(ok.body.price).toBe(900);

    const clash = await request(app)
      .put(`/api/events/${first.id}`)
      .set(authHeader(admin))
      .send({ eventCode: 'BBB-2' });
    expect(clash.status).toBe(409);
  });

  it('deletes an event and returns 404 when it is missing', async () => {
    const event = await createEventDoc();

    const res = await request(app).delete(`/api/events/${event.id}`).set(authHeader(admin));
    expect(res.status).toBe(204);

    const again = await request(app).delete(`/api/events/${event.id}`).set(authHeader(admin));
    expect(again.status).toBe(404);
  });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, sorted by date', async () => {
    await createEventDoc({ eventCode: 'LATE-1', date: daysFromNow(20) });
    await createEventDoc({ eventCode: 'SOON-1', date: daysFromNow(5) });
    await createEventDoc({ eventCode: 'PAST-1', date: daysFromNow(-5) });

    const res = await request(app).get('/api/events');
    expect(res.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SOON-1', 'LATE-1']);
  });
});
