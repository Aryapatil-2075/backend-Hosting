"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const errorHandler_1 = require("./middleware/errorHandler");
const authRoutes_1 = require("./routes/authRoutes");
const bookingRoutes_1 = require("./routes/bookingRoutes");
const eventRoutes_1 = require("./routes/eventRoutes");
function createApp() {
    const app = (0, express_1.default)();
    app.use(express_1.default.json());
    app.get('/health', (_req, res) => {
        res.json({ status: 'ok' });
    });
    app.use('/api/auth', authRoutes_1.authRouter);
    app.use('/api/events', eventRoutes_1.eventRouter);
    app.use('/api/bookings', bookingRoutes_1.bookingRouter);
    app.use(errorHandler_1.errorHandler);
    return app;
}
