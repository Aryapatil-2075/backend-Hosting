"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app_1 = require("../src/app");
const Event_1 = require("../src/models/Event");
const fixtures_1 = require("./helpers/fixtures");
const testDb_1 = require("./helpers/testDb");
const app = (0, app_1.createApp)();
let alice;
beforeAll(async () => {
    await (0, testDb_1.connectTestDb)();
});
afterAll(async () => {
    await (0, testDb_1.closeTestDb)();
});
beforeEach(async () => {
    await (0, testDb_1.clearDatabase)();
    alice = await (0, fixtures_1.userSession)(app, 'alice@example.com');
});
describe('POST /api/events/:id/book', () => {
    it('reduces seats and stores the price snapshot and total', async () => {
        const event = await (0, fixtures_1.createEventDoc)({ price: 1500, seatsAvailable: 10 });
        const res = await (0, supertest_1.default)(app).post(`/api/events/${event.id}/book`).set((0, fixtures_1.authHeader)(alice)).send({ tickets: 2 });
        expect(res.status).toBe(201);
        expect(res.body).toMatchObject({ tickets: 2, unitPrice: 1500, totalPrice: 3000, status: 'confirmed' });
        expect((await Event_1.EventModel.findById(event.id))?.seatsAvailable).toBe(8);
    });
    it.each([0, 1.5, '2', -1])('rejects invalid ticket count %p and leaves seats unchanged', async (tickets) => {
        const event = await (0, fixtures_1.createEventDoc)({ seatsAvailable: 10 });
        const res = await (0, supertest_1.default)(app).post(`/api/events/${event.id}/book`).set((0, fixtures_1.authHeader)(alice)).send({ tickets });
        expect(res.status).toBe(400);
        expect((await Event_1.EventModel.findById(event.id))?.seatsAvailable).toBe(10);
    });
    it('rejects more tickets than seats available', async () => {
        const event = await (0, fixtures_1.createEventDoc)({ seatsAvailable: 2 });
        const res = await (0, supertest_1.default)(app).post(`/api/events/${event.id}/book`).set((0, fixtures_1.authHeader)(alice)).send({ tickets: 3 });
        expect(res.status).toBe(400);
        expect((await Event_1.EventModel.findById(event.id))?.seatsAvailable).toBe(2);
    });
    it('rejects events that have already started', async () => {
        const event = await (0, fixtures_1.createEventDoc)({ date: (0, fixtures_1.daysFromNow)(-1) });
        const res = await (0, supertest_1.default)(app).post(`/api/events/${event.id}/book`).set((0, fixtures_1.authHeader)(alice)).send({ tickets: 1 });
        expect(res.status).toBe(400);
        expect(res.body.error).toBe('event has already started');
    });
    it('requires authentication', async () => {
        const event = await (0, fixtures_1.createEventDoc)();
        const res = await (0, supertest_1.default)(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
        expect(res.status).toBe(401);
    });
});
