import request from 'supertest';
import { createApp } from '../src/app';
import { createEventDoc, daysFromNow } from './helpers/fixtures';
import { clearDatabase, closeTestDb, connectTestDb } from './helpers/testDb';

const app = createApp();

beforeAll(async () => {
  await connectTestDb();
});

afterAll(async () => {
  await closeTestDb();
});

beforeEach(async () => {
  await clearDatabase();
  await createEventDoc({
    eventCode: 'A-1', name: 'Rock Night', venue: 'Mumbai Arena',
    category: 'concert', price: 1500, date: daysFromNow(5),
  });
  await createEventDoc({
    eventCode: 'B-2', name: 'Tech Talk', venue: 'Bandra Hall',
    category: 'conference', price: 2500, date: daysFromNow(15),
  });
  await createEventDoc({
    eventCode: 'C-3', name: 'Old Show', venue: 'Mumbai Arena',
    category: 'concert', price: 300, date: daysFromNow(-3),
  });
});

const codes = (body: { eventCode: string }[]) => body.map((e) => e.eventCode);

describe('GET /api/events/search', () => {
  it('matches name and venue case-insensitively, treating special characters literally', async () => {
    const byName = await request(app).get('/api/events/search').query({ name: 'rock' });
    expect(codes(byName.body)).toEqual(['A-1']);

    const byVenue = await request(app).get('/api/events/search').query({ venue: 'mumbai' });
    expect(codes(byVenue.body)).toEqual(['A-1']);

    const literal = await request(app).get('/api/events/search').query({ name: '.*' });
    expect(literal.body).toEqual([]);
  });

  it('filters by category and price range, excluding past events', async () => {
    const res = await request(app)
      .get('/api/events/search')
      .query({ category: 'concert', minPrice: 1000, maxPrice: 2000 });
    expect(codes(res.body)).toEqual(['A-1']);
  });

  it('filters by date range', async () => {
    const res = await request(app)
      .get('/api/events/search')
      .query({ dateFrom: daysFromNow(10).toISOString(), dateTo: daysFromNow(20).toISOString() });
    expect(codes(res.body)).toEqual(['B-2']);
  });

  it('returns 400 for an invalid category, invalid price text, or a reversed range', async () => {
    expect((await request(app).get('/api/events/search').query({ category: 'opera' })).status).toBe(400);
    expect((await request(app).get('/api/events/search').query({ minPrice: 'abc' })).status).toBe(400);
    expect((await request(app).get('/api/events/search').query({ minPrice: 500, maxPrice: 100 })).status).toBe(400);
  });
});
