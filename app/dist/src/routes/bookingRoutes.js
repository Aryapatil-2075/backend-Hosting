"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingRouter = void 0;
/// <reference path="../types/express.d.ts" />
const express_1 = require("express");
const asyncHandler_1 = require("../middleware/asyncHandler");
const authMiddleware_1 = require("../middleware/authMiddleware");
const bookingService_1 = require("../services/bookingService");
exports.bookingRouter = (0, express_1.Router)();
exports.bookingRouter.get('/me', authMiddleware_1.requireAuth, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json(await (0, bookingService_1.listUserBookings)(req.auth.userId));
}));
exports.bookingRouter.post('/:id/cancel', authMiddleware_1.requireAuth, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json(await (0, bookingService_1.cancelBooking)(req.params.id, req.auth.userId));
}));
