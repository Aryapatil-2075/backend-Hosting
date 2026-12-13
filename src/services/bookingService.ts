import { AppError } from '../errors/AppError';
import { BookingDocument, BookingModel } from '../models/Booking';
import { EventModel } from '../models/Event';
import { requireInteger, requireObjectId } from '../utils/validation';

const NOT_FOUND_EVENT = 'event not found';
const NOT_FOUND_BOOKING = 'booking not found';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Works out why the conditional seat update matched nothing. */
async function explainBookingFailure(eventId: string, count: number, now: Date): Promise<AppError> {
  const event = await EventModel.findById(eventId);
  if (!event) return new AppError(404, NOT_FOUND_EVENT);
  if (event.date <= now) return new AppError(400, 'event has already started');
  return new AppError(400, `only ${event.seatsAvailable} seats available, requested ${count}`);
}

export async function bookTickets(eventId: string, userId: string, tickets: unknown): Promise<BookingDocument> {
  requireObjectId(eventId, NOT_FOUND_EVENT);
  const count = requireInteger(tickets, 'tickets', 1);
  const now = new Date();

  // Single-document conditional update: seats are only taken if they exist and the event hasn't started.
  // With new: false, the returned document is the state before the update, so its price is the one at booking time.
  const event = await EventModel.findOneAndUpdate(
    { _id: eventId, date: { $gt: now }, seatsAvailable: { $gte: count } },
    { $inc: { seatsAvailable: -count } },
    { new: false }
  );
  if (!event) throw await explainBookingFailure(eventId, count, now);

  try {
    return await BookingModel.create({
      user: userId,
      event: event._id,
      tickets: count,
      unitPrice: event.price,
      totalPrice: roundMoney(event.price * count),
      status: 'confirmed',
      bookedAt: now,
    });
  } catch (err) {
    // Give the seats back if the booking couldn't be saved.
    await EventModel.updateOne({ _id: event._id }, { $inc: { seatsAvailable: count } });
    throw err;
  }
}

export async function cancelBooking(bookingId: string, userId: string): Promise<BookingDocument> {
  requireObjectId(bookingId, NOT_FOUND_BOOKING);
  const booking = await BookingModel.findById(bookingId);
  if (!booking) throw new AppError(404, NOT_FOUND_BOOKING);
  if (booking.user.toString() !== userId) {
    throw new AppError(403, 'you can only cancel your own bookings');
  }
  if (booking.status === 'cancelled') {
    throw new AppError(409, 'booking is already cancelled');
  }

  const event = await EventModel.findById(booking.event);
  if (!event) throw new AppError(404, NOT_FOUND_EVENT);
  if (event.date <= new Date()) {
    throw new AppError(400, 'event has already started');
  }

  // Only one request can move a booking from confirmed to cancelled, so seats are returned once.
  const cancelled = await BookingModel.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: new Date() },
    { new: true }
  );
  if (!cancelled) throw new AppError(409, 'booking is already cancelled');

  await EventModel.updateOne({ _id: event._id }, { $inc: { seatsAvailable: booking.tickets } });
  return cancelled;
}

export function listUserBookings(userId: string) {
  return BookingModel.find({ user: userId })
    .sort({ bookedAt: -1 })
    .populate('event', 'eventCode name venue date price');
}
