"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BookingModel = void 0;
const mongoose_1 = require("mongoose");
const bookingSchema = new mongoose_1.Schema({
    user: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Event', required: true },
    tickets: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
    bookedAt: { type: Date, default: Date.now },
    cancelledAt: { type: Date },
}, { timestamps: true });
bookingSchema.index({ user: 1, bookedAt: -1 });
bookingSchema.index({ event: 1, status: 1 });
exports.BookingModel = (0, mongoose_1.model)('Booking', bookingSchema);
