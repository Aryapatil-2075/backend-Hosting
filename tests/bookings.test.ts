import request from 'supertest';
import { createApp } from '../src/app';
import { EventModel } from '../src/models/Event';
import { authHeader, createEventDoc, daysFromNow, Session, userSession } from './helpers/fixtures';
import { clearDatabase, closeTestDb, connectTestDb } from './helpers/testDb';

const app = createApp();
let alice: Session;
let bob: Session;
let admin: Session;

beforeAll(async () => {
  await connectTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

beforeEach(async () => {
  await clearDatabase();
  alice = await userSession(app, 'alice@example.com');
  bob = await userSession(app, 'bob@example.com');
  admin = await userSession(app, 'admin@example.com', 'admin');
});

async function bookAs(session: Session, eventId: string, tickets = 2) {
  return request(app).post(`/api/events/${eventId}/book`).set(authHeader(session)).send({ tickets });
}

describe('POST /api/bookings/:id/cancel', () => {
  it('lets the owner cancel and returns the seats', async () => {
    const event = await createEventDoc({ seatsAvailable: 10 });
    const booking = await bookAs(alice, event.id, 2);

    const res = await request(app).post(`/api/bookings/${booking.body._id}/cancel`).set(authHeader(alice));

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
    expect((await EventModel.findById(event.id))?.seatsAvailable).toBe(10);
  });

  it('returns 403 for another user', async () => {
    const event = await createEventDoc();
    const booking = await bookAs(alice, event.id);

    const res = await request(app).post(`/api/bookings/${booking.body._id}/cancel`).set(authHeader(bob));
    expect(res.status).toBe(403);
  });

  it('returns 409 on a second cancel and does not return seats twice', async () => {
    const event = await createEventDoc({ seatsAvailable: 10 });
    const booking = await bookAs(alice, event.id, 2);

    await request(app).post(`/api/bookings/${booking.body._id}/cancel`).set(authHeader(alice));
    const again = await request(app).post(`/api/bookings/${booking.body._id}/cancel`).set(authHeader(alice));

    expect(again.status).toBe(409);
    expect((await EventModel.findById(event.id))?.seatsAvailable).toBe(10);
  });

  it('returns 400 once the event has started', async () => {
    const event = await createEventDoc({ seatsAvailable: 10 });
    const booking = await bookAs(alice, event.id, 1);
    await EventModel.updateOne({ _id: event.id }, { date: daysFromNow(-1) });

    const res = await request(app).post(`/api/bookings/${booking.body._id}/cancel`).set(authHeader(alice));
    expect(res.status).toBe(400);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats', async () => {
    const event = await createEventDoc({ seatsAvailable: 5 });
    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(authHeader(admin)).send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(55);
  });

  it('returns 403 for non-admins and 400 for non-positive counts', async () => {
    const event = await createEventDoc();
    expect((await request(app).post(`/api/events/${event.id}/add-seats`).set(authHeader(alice)).send({ seats: 5 })).status).toBe(403);
    expect((await request(app).post(`/api/events/${event.id}/add-seats`).set(authHeader(admin)).send({ seats: 0 })).status).toBe(400);
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the caller bookings, newest first', async () => {
    const first = await createEventDoc({ eventCode: 'ONE-1' });
    const second = await createEventDoc({ eventCode: 'TWO-2' });
    await bookAs(alice, first.id, 1);
    await bookAs(alice, second.id, 1);
    await bookAs(bob, first.id, 1);

    const res = await request(app).get('/api/bookings/me').set(authHeader(alice));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].event.eventCode).toBe('TWO-2');
  });
});
