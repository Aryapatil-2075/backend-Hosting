"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookTickets = bookTickets;
exports.cancelBooking = cancelBooking;
exports.listUserBookings = listUserBookings;
const AppError_1 = require("../errors/AppError");
const Booking_1 = require("../models/Booking");
const Event_1 = require("../models/Event");
const validation_1 = require("../utils/validation");
const NOT_FOUND_EVENT = 'event not found';
const NOT_FOUND_BOOKING = 'booking not found';
function roundMoney(value) {
    return Math.round(value * 100) / 100;
}
/** Works out why the conditional seat update matched nothing. */
async function explainBookingFailure(eventId, count, now) {
    const event = await Event_1.EventModel.findById(eventId);
    if (!event)
        return new AppError_1.AppError(404, NOT_FOUND_EVENT);
    if (event.date <= now)
        return new AppError_1.AppError(400, 'event has already started');
    return new AppError_1.AppError(400, `only ${event.seatsAvailable} seats available, requested ${count}`);
}
async function bookTickets(eventId, userId, tickets) {
    (0, validation_1.requireObjectId)(eventId, NOT_FOUND_EVENT);
    const count = (0, validation_1.requireInteger)(tickets, 'tickets', 1);
    const now = new Date();
    // Single-document conditional update: seats are only taken if they exist and the event hasn't started.
    // With new: false, the returned document is the state before the update, so its price is the one at booking time.
    const event = await Event_1.EventModel.findOneAndUpdate({ _id: eventId, date: { $gt: now }, seatsAvailable: { $gte: count } }, { $inc: { seatsAvailable: -count } }, { new: false });
    if (!event)
        throw await explainBookingFailure(eventId, count, now);
    try {
        return await Booking_1.BookingModel.create({
            user: userId,
            event: event._id,
            tickets: count,
            unitPrice: event.price,
            totalPrice: roundMoney(event.price * count),
            status: 'confirmed',
            bookedAt: now,
        });
    }
    catch (err) {
        // Give the seats back if the booking couldn't be saved.
        await Event_1.EventModel.updateOne({ _id: event._id }, { $inc: { seatsAvailable: count } });
        throw err;
    }
}
async function cancelBooking(bookingId, userId) {
    (0, validation_1.requireObjectId)(bookingId, NOT_FOUND_BOOKING);
    const booking = await Booking_1.BookingModel.findById(bookingId);
    if (!booking)
        throw new AppError_1.AppError(404, NOT_FOUND_BOOKING);
    if (booking.user.toString() !== userId) {
        throw new AppError_1.AppError(403, 'you can only cancel your own bookings');
    }
    if (booking.status === 'cancelled') {
        throw new AppError_1.AppError(409, 'booking is already cancelled');
    }
    const event = await Event_1.EventModel.findById(booking.event);
    if (!event)
        throw new AppError_1.AppError(404, NOT_FOUND_EVENT);
    if (event.date <= new Date()) {
        throw new AppError_1.AppError(400, 'event has already started');
    }
    // Only one request can move a booking from confirmed to cancelled, so seats are returned once.
    const cancelled = await Booking_1.BookingModel.findOneAndUpdate({ _id: booking._id, status: 'confirmed' }, { status: 'cancelled', cancelledAt: new Date() }, { new: true });
    if (!cancelled)
        throw new AppError_1.AppError(409, 'booking is already cancelled');
    await Event_1.EventModel.updateOne({ _id: event._id }, { $inc: { seatsAvailable: booking.tickets } });
    return cancelled;
}
function listUserBookings(userId) {
    return Booking_1.BookingModel.find({ user: userId })
        .sort({ bookedAt: -1 })
        .populate('event', 'eventCode name venue date price');
}
