"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventRouter = void 0;
/// <reference path="../types/express.d.ts" />
const express_1 = require("express");
const asyncHandler_1 = require("../middleware/asyncHandler");
const authMiddleware_1 = require("../middleware/authMiddleware");
const bookingService_1 = require("../services/bookingService");
const eventService = __importStar(require("../services/eventService"));
exports.eventRouter = (0, express_1.Router)();
exports.eventRouter.get('/', (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    res.json(await eventService.listUpcomingEvents());
}));
exports.eventRouter.get('/search', (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json(await eventService.searchEvents(req.query));
}));
exports.eventRouter.post('/', authMiddleware_1.requireAuth, authMiddleware_1.requireAdmin, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const event = await eventService.createEvent(req.body ?? {}, req.auth.userId);
    res.status(201).json(event);
}));
exports.eventRouter.put('/:id', authMiddleware_1.requireAuth, authMiddleware_1.requireAdmin, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json(await eventService.updateEvent(req.params.id, req.body ?? {}));
}));
exports.eventRouter.delete('/:id', authMiddleware_1.requireAuth, authMiddleware_1.requireAdmin, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    await eventService.deleteEvent(req.params.id);
    res.status(204).end();
}));
exports.eventRouter.post('/:id/add-seats', authMiddleware_1.requireAuth, authMiddleware_1.requireAdmin, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json(await eventService.addSeats(req.params.id, req.body?.seats));
}));
exports.eventRouter.post('/:id/book', authMiddleware_1.requireAuth, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const booking = await (0, bookingService_1.bookTickets)(req.params.id, req.auth.userId, req.body?.tickets);
    res.status(201).json(booking);
}));
