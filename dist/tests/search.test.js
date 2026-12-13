"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app_1 = require("../src/app");
const fixtures_1 = require("./helpers/fixtures");
const testDb_1 = require("./helpers/testDb");
const app = (0, app_1.createApp)();
beforeAll(async () => {
    await (0, testDb_1.connectTestDb)();
});
afterAll(async () => {
    await (0, testDb_1.closeTestDb)();
});
beforeEach(async () => {
    await (0, testDb_1.clearDatabase)();
    await (0, fixtures_1.createEventDoc)({
        eventCode: 'A-1', name: 'Rock Night', venue: 'Mumbai Arena',
        category: 'concert', price: 1500, date: (0, fixtures_1.daysFromNow)(5),
    });
    await (0, fixtures_1.createEventDoc)({
        eventCode: 'B-2', name: 'Tech Talk', venue: 'Bandra Hall',
        category: 'conference', price: 2500, date: (0, fixtures_1.daysFromNow)(15),
    });
    await (0, fixtures_1.createEventDoc)({
        eventCode: 'C-3', name: 'Old Show', venue: 'Mumbai Arena',
        category: 'concert', price: 300, date: (0, fixtures_1.daysFromNow)(-3),
    });
});
const codes = (body) => body.map((e) => e.eventCode);
describe('GET /api/events/search', () => {
    it('matches name and venue case-insensitively, treating special characters literally', async () => {
        const byName = await (0, supertest_1.default)(app).get('/api/events/search').query({ name: 'rock' });
        expect(codes(byName.body)).toEqual(['A-1']);
        const byVenue = await (0, supertest_1.default)(app).get('/api/events/search').query({ venue: 'mumbai' });
        expect(codes(byVenue.body)).toEqual(['A-1']);
        const literal = await (0, supertest_1.default)(app).get('/api/events/search').query({ name: '.*' });
        expect(literal.body).toEqual([]);
    });
    it('filters by category and price range, excluding past events', async () => {
        const res = await (0, supertest_1.default)(app)
            .get('/api/events/search')
            .query({ category: 'concert', minPrice: 1000, maxPrice: 2000 });
        expect(codes(res.body)).toEqual(['A-1']);
    });
    it('filters by date range', async () => {
        const res = await (0, supertest_1.default)(app)
            .get('/api/events/search')
            .query({ dateFrom: (0, fixtures_1.daysFromNow)(10).toISOString(), dateTo: (0, fixtures_1.daysFromNow)(20).toISOString() });
        expect(codes(res.body)).toEqual(['B-2']);
    });
    it('returns 400 for an invalid category, invalid price text, or a reversed range', async () => {
        expect((await (0, supertest_1.default)(app).get('/api/events/search').query({ category: 'opera' })).status).toBe(400);
        expect((await (0, supertest_1.default)(app).get('/api/events/search').query({ minPrice: 'abc' })).status).toBe(400);
        expect((await (0, supertest_1.default)(app).get('/api/events/search').query({ minPrice: 500, maxPrice: 100 })).status).toBe(400);
    });
});
