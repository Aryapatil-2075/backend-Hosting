"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseEventInput = parseEventInput;
exports.createEvent = createEvent;
exports.updateEvent = updateEvent;
exports.deleteEvent = deleteEvent;
exports.addSeats = addSeats;
exports.listUpcomingEvents = listUpcomingEvents;
exports.searchEvents = searchEvents;
const mongoose_1 = require("mongoose");
const AppError_1 = require("../errors/AppError");
const Event_1 = require("../models/Event");
const validation_1 = require("../utils/validation");
const REQUIRED_FIELDS = [
    'eventCode', 'name', 'venue', 'category', 'date', 'price', 'seatsAvailable',
];
const NOT_FOUND = 'event not found';
function parseDate(value) {
    const date = typeof value === 'string' || typeof value === 'number' ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) {
        throw new AppError_1.AppError(400, 'date is invalid');
    }
    return date;
}
function parseEventInput(body, partial = false) {
    if (!partial) {
        const missing = REQUIRED_FIELDS.filter((field) => body[field] === undefined || body[field] === '');
        if (missing.length > 0) {
            throw new AppError_1.AppError(400, `missing fields: ${missing.join(', ')}`);
        }
    }
    const changes = {};
    if (body.eventCode !== undefined)
        changes.eventCode = (0, validation_1.requireText)(body.eventCode, 'eventCode').toUpperCase();
    if (body.name !== undefined)
        changes.name = (0, validation_1.requireText)(body.name, 'name');
    if (body.venue !== undefined)
        changes.venue = (0, validation_1.requireText)(body.venue, 'venue');
    if (body.category !== undefined) {
        if (!Event_1.EVENT_CATEGORIES.includes(body.category)) {
            throw new AppError_1.AppError(400, `category must be one of: ${Event_1.EVENT_CATEGORIES.join(', ')}`);
        }
        changes.category = body.category;
    }
    if (body.date !== undefined)
        changes.date = parseDate(body.date);
    if (body.price !== undefined)
        changes.price = (0, validation_1.requireNumber)(body.price, 'price', 0);
    if (body.seatsAvailable !== undefined) {
        changes.seatsAvailable = (0, validation_1.requireInteger)(body.seatsAvailable, 'seatsAvailable', 0);
    }
    return changes;
}
async function assertEventCodeFree(eventCode, exceptId) {
    const filter = exceptId ? { eventCode, _id: { $ne: exceptId } } : { eventCode };
    if (await Event_1.EventModel.exists(filter)) {
        throw new AppError_1.AppError(409, 'event code already exists');
    }
}
async function createEvent(body, adminId) {
    const data = parseEventInput(body);
    await assertEventCodeFree(data.eventCode);
    return Event_1.EventModel.create({ ...data, createdBy: new mongoose_1.Types.ObjectId(adminId) });
}
async function updateEvent(id, body) {
    (0, validation_1.requireObjectId)(id, NOT_FOUND);
    const changes = parseEventInput(body, true);
    if (changes.eventCode) {
        await assertEventCodeFree(changes.eventCode, id);
    }
    const event = await Event_1.EventModel.findByIdAndUpdate(id, changes, { new: true, runValidators: true });
    if (!event)
        throw new AppError_1.AppError(404, NOT_FOUND);
    return event;
}
async function deleteEvent(id) {
    (0, validation_1.requireObjectId)(id, NOT_FOUND);
    const deleted = await Event_1.EventModel.findByIdAndDelete(id);
    if (!deleted)
        throw new AppError_1.AppError(404, NOT_FOUND);
}
async function addSeats(id, seats) {
    (0, validation_1.requireObjectId)(id, NOT_FOUND);
    const count = (0, validation_1.requireInteger)(seats, 'seats', 1);
    const event = await Event_1.EventModel.findByIdAndUpdate(id, { $inc: { seatsAvailable: count } }, { new: true });
    if (!event)
        throw new AppError_1.AppError(404, NOT_FOUND);
    return event;
}
function listUpcomingEvents(now = new Date()) {
    return Event_1.EventModel.find({ date: { $gt: now } }).sort({ date: 1 });
}
function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
/** Searches only upcoming events. All filters are optional and combine with AND. */
function searchEvents(params, now = new Date()) {
    const filter = {};
    const date = { $gt: now };
    const price = {};
    if (params.name !== undefined) {
        filter.name = { $regex: escapeRegex((0, validation_1.requireText)(params.name, 'name')), $options: 'i' };
    }
    if (params.venue !== undefined) {
        filter.venue = { $regex: escapeRegex((0, validation_1.requireText)(params.venue, 'venue')), $options: 'i' };
    }
    if (params.category !== undefined) {
        if (!Event_1.EVENT_CATEGORIES.includes(params.category)) {
            throw new AppError_1.AppError(400, `category must be one of: ${Event_1.EVENT_CATEGORIES.join(', ')}`);
        }
        filter.category = params.category;
    }
    if (params.dateFrom !== undefined)
        date.$gte = parseDate(params.dateFrom);
    if (params.dateTo !== undefined)
        date.$lte = parseDate(params.dateTo);
    if (date.$gte && date.$lte && date.$gte > date.$lte) {
        throw new AppError_1.AppError(400, 'dateFrom must be before dateTo');
    }
    filter.date = date;
    // Query-string values arrive as text, so convert them before validating.
    if (params.minPrice !== undefined) {
        price.$gte = (0, validation_1.requireNumber)(Number(params.minPrice), 'minPrice', 0);
    }
    if (params.maxPrice !== undefined) {
        price.$lte = (0, validation_1.requireNumber)(Number(params.maxPrice), 'maxPrice', 0);
    }
    if (price.$gte !== undefined && price.$lte !== undefined && price.$gte > price.$lte) {
        throw new AppError_1.AppError(400, 'minPrice must be less than or equal to maxPrice');
    }
    if (Object.keys(price).length > 0)
        filter.price = price;
    return Event_1.EventModel.find(filter).sort({ date: 1 });
}
