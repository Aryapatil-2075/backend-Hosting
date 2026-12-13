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
let bob;
let admin;
beforeAll(async () => {
    await (0, testDb_1.connectTestDb)();
});
afterAll(async () => {
    await (0, testDb_1.closeTestDb)();
});
beforeEach(async () => {
    await (0, testDb_1.clearDatabase)();
    alice = await (0, fixtures_1.userSession)(app, 'alice@example.com');
    bob = await (0, fixtures_1.userSession)(app, 'bob@example.com');
    admin = await (0, fixtures_1.userSession)(app, 'admin@example.com', 'admin');
});
async function bookAs(session, eventId, tickets = 2) {
    return (0, supertest_1.default)(app).post(`/api/events/${eventId}/book`).set((0, fixtures_1.authHeader)(session)).send({ tickets });
}
describe('POST /api/bookings/:id/cancel', () => {
    it('lets the owner cancel and returns the seats', async () => {
        const event = await (0, fixtures_1.createEventDoc)({ seatsAvailable: 10 });
        const booking = await bookAs(alice, event.id, 2);
        const res = await (0, supertest_1.default)(app).post(`/api/bookings/${booking.body._id}/cancel`).set((0, fixtures_1.authHeader)(alice));
        expect(res.status).toBe(200);
        expect(res.body.status).toBe('cancelled');
        expect((await Event_1.EventModel.findById(event.id))?.seatsAvailable).toBe(10);
    });
    it('returns 403 for another user', async () => {
        const event = await (0, fixtures_1.createEventDoc)();
        const booking = await bookAs(alice, event.id);
        const res = await (0, supertest_1.default)(app).post(`/api/bookings/${booking.body._id}/cancel`).set((0, fixtures_1.authHeader)(bob));
        expect(res.status).toBe(403);
    });
    it('returns 409 on a second cancel and does not return seats twice', async () => {
        const event = await (0, fixtures_1.createEventDoc)({ seatsAvailable: 10 });
        const booking = await bookAs(alice, event.id, 2);
        await (0, supertest_1.default)(app).post(`/api/bookings/${booking.body._id}/cancel`).set((0, fixtures_1.authHeader)(alice));
        const again = await (0, supertest_1.default)(app).post(`/api/bookings/${booking.body._id}/cancel`).set((0, fixtures_1.authHeader)(alice));
        expect(again.status).toBe(409);
        expect((await Event_1.EventModel.findById(event.id))?.seatsAvailable).toBe(10);
    });
    it('returns 400 once the event has started', async () => {
        const event = await (0, fixtures_1.createEventDoc)({ seatsAvailable: 10 });
        const booking = await bookAs(alice, event.id, 1);
        await Event_1.EventModel.updateOne({ _id: event.id }, { date: (0, fixtures_1.daysFromNow)(-1) });
        const res = await (0, supertest_1.default)(app).post(`/api/bookings/${booking.body._id}/cancel`).set((0, fixtures_1.authHeader)(alice));
        expect(res.status).toBe(400);
    });
});
describe('POST /api/events/:id/add-seats', () => {
    it('lets an admin add seats', async () => {
        const event = await (0, fixtures_1.createEventDoc)({ seatsAvailable: 5 });
        const res = await (0, supertest_1.default)(app).post(`/api/events/${event.id}/add-seats`).set((0, fixtures_1.authHeader)(admin)).send({ seats: 50 });
        expect(res.status).toBe(200);
        expect(res.body.seatsAvailable).toBe(55);
    });
    it('returns 403 for non-admins and 400 for non-positive counts', async () => {
        const event = await (0, fixtures_1.createEventDoc)();
        expect((await (0, supertest_1.default)(app).post(`/api/events/${event.id}/add-seats`).set((0, fixtures_1.authHeader)(alice)).send({ seats: 5 })).status).toBe(403);
        expect((await (0, supertest_1.default)(app).post(`/api/events/${event.id}/add-seats`).set((0, fixtures_1.authHeader)(admin)).send({ seats: 0 })).status).toBe(400);
    });
});
describe('GET /api/bookings/me', () => {
    it('returns only the caller bookings, newest first', async () => {
        const first = await (0, fixtures_1.createEventDoc)({ eventCode: 'ONE-1' });
        const second = await (0, fixtures_1.createEventDoc)({ eventCode: 'TWO-2' });
        await bookAs(alice, first.id, 1);
        await bookAs(alice, second.id, 1);
        await bookAs(bob, first.id, 1);
        const res = await (0, supertest_1.default)(app).get('/api/bookings/me').set((0, fixtures_1.authHeader)(alice));
        expect(res.status).toBe(200);
        expect(res.body).toHaveLength(2);
        expect(res.body[0].event.eventCode).toBe('TWO-2');
    });
});
