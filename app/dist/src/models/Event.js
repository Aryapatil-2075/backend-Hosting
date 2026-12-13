"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventModel = exports.EVENT_CATEGORIES = void 0;
const mongoose_1 = require("mongoose");
exports.EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];
const eventSchema = new mongoose_1.Schema({
    eventCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: [...exports.EVENT_CATEGORIES] },
    date: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
    createdBy: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
eventSchema.index({ date: 1 });
eventSchema.index({ category: 1 });
exports.EventModel = (0, mongoose_1.model)('Event', eventSchema);
