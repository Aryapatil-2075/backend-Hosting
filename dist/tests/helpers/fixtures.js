"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.daysFromNow = exports.authHeader = void 0;
exports.userSession = userSession;
exports.createEventDoc = createEventDoc;
const mongoose_1 = require("mongoose");
const supertest_1 = __importDefault(require("supertest"));
const Event_1 = require("../../src/models/Event");
const User_1 = require("../../src/models/User");
const PASSWORD = 'Password@123';
/** Registers a user, promotes them if needed, then logs in so the token carries the right role. */
async function userSession(app, email, role = 'user') {
    await (0, supertest_1.default)(app).post('/api/auth/register').send({ name: 'Tester', email, password: PASSWORD });
    if (role === 'admin') {
        await User_1.UserModel.updateOne({ email }, { role: 'admin' });
    }
    const login = await (0, supertest_1.default)(app).post('/api/auth/login').send({ email, password: PASSWORD });
    return { token: login.body.token, id: login.body.user.id };
}
const authHeader = (session) => ({ Authorization: `Bearer ${session.token}` });
exports.authHeader = authHeader;
const daysFromNow = (days) => new Date(Date.now() + days * 86400000);
exports.daysFromNow = daysFromNow;
function createEventDoc(overrides = {}) {
    return Event_1.EventModel.create({
        eventCode: 'CON-001',
        name: 'Night Lights',
        venue: 'Mumbai Arena',
        category: 'concert',
        date: (0, exports.daysFromNow)(10),
        price: 1500,
        seatsAvailable: 10,
        createdBy: new mongoose_1.Types.ObjectId(),
        ...overrides,
    });
}
