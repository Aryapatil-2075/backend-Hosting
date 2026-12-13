"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const supertest_1 = __importDefault(require("supertest"));
const app_1 = require("../src/app");
const authMiddleware_1 = require("../src/middleware/authMiddleware");
const errorHandler_1 = require("../src/middleware/errorHandler");
const User_1 = require("../src/models/User");
const testDb_1 = require("./helpers/testDb");
const app = (0, app_1.createApp)();
const alice = { name: 'Alice', email: 'alice@example.com', password: 'Alice@12345' };
beforeAll(async () => {
    await (0, testDb_1.connectTestDb)();
});
beforeEach(async () => {
    await (0, testDb_1.clearDatabase)();
});
afterAll(async () => {
    await (0, testDb_1.closeTestDb)();
});
describe('POST /api/auth/register', () => {
    it('creates a user with a hashed password and returns a token', async () => {
        const res = await (0, supertest_1.default)(app).post('/api/auth/register').send(alice);
        expect(res.status).toBe(201);
        expect(res.body.token).toEqual(expect.any(String));
        expect(res.body.user).toMatchObject({ name: 'Alice', email: 'alice@example.com', role: 'user' });
        expect(res.body.user.passwordHash).toBeUndefined();
        const stored = await User_1.UserModel.findOne({ email: alice.email }).select('+passwordHash');
        expect(stored?.passwordHash).toBeDefined();
        expect(stored?.passwordHash).not.toBe(alice.password);
    });
    it('rejects a duplicate email with 409', async () => {
        await (0, supertest_1.default)(app).post('/api/auth/register').send(alice);
        const res = await (0, supertest_1.default)(app).post('/api/auth/register').send(alice);
        expect(res.status).toBe(409);
        expect(res.body.error).toBe('email is already registered');
    });
    it('rejects a password shorter than 8 characters with 400', async () => {
        const res = await (0, supertest_1.default)(app).post('/api/auth/register').send({ ...alice, password: 'short' });
        expect(res.status).toBe(400);
    });
});
describe('POST /api/auth/login', () => {
    beforeEach(async () => {
        await (0, supertest_1.default)(app).post('/api/auth/register').send(alice);
    });
    it('returns a token for valid credentials', async () => {
        const res = await (0, supertest_1.default)(app)
            .post('/api/auth/login')
            .send({ email: alice.email, password: alice.password });
        expect(res.status).toBe(200);
        expect(res.body.token).toEqual(expect.any(String));
    });
    it('returns 401 for a wrong password', async () => {
        const res = await (0, supertest_1.default)(app)
            .post('/api/auth/login')
            .send({ email: alice.email, password: 'WrongPass1' });
        expect(res.status).toBe(401);
        expect(res.body.error).toBe('invalid email or password');
    });
});
describe('requireAuth and requireAdmin', () => {
    const guarded = (0, express_1.default)();
    guarded.get('/protected', authMiddleware_1.requireAuth, (_req, res) => {
        res.json({ ok: true });
    });
    guarded.get('/admin-only', authMiddleware_1.requireAuth, authMiddleware_1.requireAdmin, (_req, res) => {
        res.json({ ok: true });
    });
    guarded.use(errorHandler_1.errorHandler);
    it('blocks requests without a token with 401', async () => {
        const res = await (0, supertest_1.default)(guarded).get('/protected');
        expect(res.status).toBe(401);
    });
    it('blocks non-admin users with 403', async () => {
        const register = await (0, supertest_1.default)(app).post('/api/auth/register').send(alice);
        const res = await (0, supertest_1.default)(guarded)
            .get('/admin-only')
            .set('Authorization', `Bearer ${register.body.token}`);
        expect(res.status).toBe(403);
    });
});
