import request from 'supertest';
import { createApp } from '../src/app';
import { EventModel } from '../src/models/Event';
import { authHeader, createEventDoc, daysFromNow, Session, userSession } from './helpers/fixtures';
import { clearDatabase, closeTestDb, connectTestDb } from './helpers/testDb';

const app = createApp();
let alice: Session;

beforeAll(async () => {
  await connectTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

beforeEach(async () => {
  await clearDatabase();
  alice = await userSession(app, 'alice@example.com');
});

describe('POST /api/events/:id/book', () => {
  it('reduces seats and stores the price snapshot and total', async () => {
    const event = await createEventDoc({ price: 1500, seatsAvailable: 10 });

    const res = await request(app).post(`/api/events/${event.id}/book`).set(authHeader(alice)).send({ tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ tickets: 2, unitPrice: 1500, totalPrice: 3000, status: 'confirmed' });
    expect((await EventModel.findById(event.id))?.seatsAvailable).toBe(8);
  });

  it.each([0, 1.5, '2', -1])('rejects invalid ticket count %p and leaves seats unchanged', async (tickets) => {
    const event = await createEventDoc({ seatsAvailable: 10 });

    const res = await request(app).post(`/api/events/${event.id}/book`).set(authHeader(alice)).send({ tickets });

    expect(res.status).toBe(400);
    expect((await EventModel.findById(event.id))?.seatsAvailable).toBe(10);
  });

  it('rejects more tickets than seats available', async () => {
    const event = await createEventDoc({ seatsAvailable: 2 });
    const res = await request(app).post(`/api/events/${event.id}/book`).set(authHeader(alice)).send({ tickets: 3 });

    expect(res.status).toBe(400);
    expect((await EventModel.findById(event.id))?.seatsAvailable).toBe(2);
  });

  it('rejects events that have already started', async () => {
    const event = await createEventDoc({ date: daysFromNow(-1) });
    const res = await request(app).post(`/api/events/${event.id}/book`).set(authHeader(alice)).send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('event has already started');
  });

  it('requires authentication', async () => {
    const event = await createEventDoc();
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });
});
