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
let admin;
let user;
const eventBody = () => ({
    eventCode: 'CON-001',
    name: 'Night Lights',
    venue: 'Mumbai Arena',
    category: 'concert',
    date: (0, fixtures_1.daysFromNow)(10).toISOString(),
    price: 1500,
    seatsAvailable: 100,
});
beforeAll(async () => {
    await (0, testDb_1.connectTestDb)();
});
afterAll(async () => {
    await (0, testDb_1.closeTestDb)();
});
beforeEach(async () => {
    await (0, testDb_1.clearDatabase)();
    admin = await (0, fixtures_1.userSession)(app, 'admin@example.com', 'admin');
    user = await (0, fixtures_1.userSession)(app, 'user@example.com');
});
describe('POST /api/events', () => {
    it('lets an admin create an event', async () => {
        const res = await (0, supertest_1.default)(app).post('/api/events').set((0, fixtures_1.authHeader)(admin)).send(eventBody());
        expect(res.status).toBe(201);
        expect(res.body.eventCode).toBe('CON-001');
    });
    it('returns 403 for a non-admin user', async () => {
        const res = await (0, supertest_1.default)(app).post('/api/events').set((0, fixtures_1.authHeader)(user)).send(eventBody());
        expect(res.status).toBe(403);
    });
    it('rejects a duplicate event code with 409', async () => {
        await (0, supertest_1.default)(app).post('/api/events').set((0, fixtures_1.authHeader)(admin)).send(eventBody());
        const res = await (0, supertest_1.default)(app).post('/api/events').set((0, fixtures_1.authHeader)(admin)).send(eventBody());
        expect(res.status).toBe(409);
        expect(res.body.error).toBe('event code already exists');
    });
    it('rejects missing fields with 400', async () => {
        const res = await (0, supertest_1.default)(app).post('/api/events').set((0, fixtures_1.authHeader)(admin)).send({ name: 'Only a name' });
        expect(res.status).toBe(400);
    });
});
describe('PUT and DELETE /api/events/:id', () => {
    it('updates an event and rejects a code used by another event', async () => {
        const first = await (0, fixtures_1.createEventDoc)({ eventCode: 'AAA-1' });
        await (0, fixtures_1.createEventDoc)({ eventCode: 'BBB-2' });
        const ok = await (0, supertest_1.default)(app).put(`/api/events/${first.id}`).set((0, fixtures_1.authHeader)(admin)).send({ price: 900 });
        expect(ok.status).toBe(200);
        expect(ok.body.price).toBe(900);
        const clash = await (0, supertest_1.default)(app)
            .put(`/api/events/${first.id}`)
            .set((0, fixtures_1.authHeader)(admin))
            .send({ eventCode: 'BBB-2' });
        expect(clash.status).toBe(409);
    });
    it('deletes an event and returns 404 when it is missing', async () => {
        const event = await (0, fixtures_1.createEventDoc)();
        const res = await (0, supertest_1.default)(app).delete(`/api/events/${event.id}`).set((0, fixtures_1.authHeader)(admin));
        expect(res.status).toBe(204);
        const again = await (0, supertest_1.default)(app).delete(`/api/events/${event.id}`).set((0, fixtures_1.authHeader)(admin));
        expect(again.status).toBe(404);
    });
});
describe('GET /api/events', () => {
    it('lists only upcoming events, sorted by date', async () => {
        await (0, fixtures_1.createEventDoc)({ eventCode: 'LATE-1', date: (0, fixtures_1.daysFromNow)(20) });
        await (0, fixtures_1.createEventDoc)({ eventCode: 'SOON-1', date: (0, fixtures_1.daysFromNow)(5) });
        await (0, fixtures_1.createEventDoc)({ eventCode: 'PAST-1', date: (0, fixtures_1.daysFromNow)(-5) });
        const res = await (0, supertest_1.default)(app).get('/api/events');
        expect(res.body.map((e) => e.eventCode)).toEqual(['SOON-1', 'LATE-1']);
    });
});
