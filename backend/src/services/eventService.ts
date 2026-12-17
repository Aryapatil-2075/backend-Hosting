import { FilterQuery, Types } from 'mongoose';
import { AppError } from '../errors/AppError';
import { EVENT_CATEGORIES, EventCategory, EventDocument, EventModel } from '../models/Event';
import { requireInteger, requireNumber, requireObjectId, requireText } from '../utils/validation';

export interface EventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  date: Date;
  price: number;
  seatsAvailable: number;
}

const REQUIRED_FIELDS: (keyof EventInput)[] = [
  'eventCode', 'name', 'venue', 'category', 'date', 'price', 'seatsAvailable',
];
const NOT_FOUND = 'event not found';

function parseDate(value: unknown): Date {
  const date = typeof value === 'string' || typeof value === 'number' ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) {
    throw new AppError(400, 'date is invalid');
  }
  return date;
}

export function parseEventInput(body: Record<string, unknown>, partial = false): Partial<EventInput> {
  if (!partial) {
    const missing = REQUIRED_FIELDS.filter((field) => body[field] === undefined || body[field] === '');
    if (missing.length > 0) {
      throw new AppError(400, `missing fields: ${missing.join(', ')}`);
    }
  }

  const changes: Partial<EventInput> = {};
  if (body.eventCode !== undefined) changes.eventCode = requireText(body.eventCode, 'eventCode').toUpperCase();
  if (body.name !== undefined) changes.name = requireText(body.name, 'name');
  if (body.venue !== undefined) changes.venue = requireText(body.venue, 'venue');
  if (body.category !== undefined) {
    if (!EVENT_CATEGORIES.includes(body.category as EventCategory)) {
      throw new AppError(400, `category must be one of: ${EVENT_CATEGORIES.join(', ')}`);
    }
    changes.category = body.category as EventCategory;
  }
  if (body.date !== undefined) changes.date = parseDate(body.date);
  if (body.price !== undefined) changes.price = requireNumber(body.price, 'price', 0);
  if (body.seatsAvailable !== undefined) {
    changes.seatsAvailable = requireInteger(body.seatsAvailable, 'seatsAvailable', 0);
  }
  return changes;
}

async function assertEventCodeFree(eventCode: string, exceptId?: string): Promise<void> {
  const filter = exceptId ? { eventCode, _id: { $ne: exceptId } } : { eventCode };
  if (await EventModel.exists(filter)) {
    throw new AppError(409, 'event code already exists');
  }
}

export async function createEvent(body: Record<string, unknown>, adminId: string): Promise<EventDocument> {
  const data = parseEventInput(body) as EventInput;
  await assertEventCodeFree(data.eventCode);
  return EventModel.create({ ...data, createdBy: new Types.ObjectId(adminId) });
}

export async function updateEvent(id: string, body: Record<string, unknown>): Promise<EventDocument> {
  requireObjectId(id, NOT_FOUND);
  const changes = parseEventInput(body, true);
  if (changes.eventCode) {
    await assertEventCodeFree(changes.eventCode, id);
  }
  const event = await EventModel.findByIdAndUpdate(id, changes, { new: true, runValidators: true });
  if (!event) throw new AppError(404, NOT_FOUND);
  return event;
}

export async function deleteEvent(id: string): Promise<void> {
  requireObjectId(id, NOT_FOUND);
  const deleted = await EventModel.findByIdAndDelete(id);
  if (!deleted) throw new AppError(404, NOT_FOUND);
}

export async function addSeats(id: string, seats: unknown): Promise<EventDocument> {
  requireObjectId(id, NOT_FOUND);
  const count = requireInteger(seats, 'seats', 1);
  const event = await EventModel.findByIdAndUpdate(id, { $inc: { seatsAvailable: count } }, { new: true });
  if (!event) throw new AppError(404, NOT_FOUND);
  return event;
}

export function listUpcomingEvents(now = new Date()) {
  return EventModel.find({ date: { $gt: now } }).sort({ date: 1 });
}

export interface SearchParams {
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateFrom?: unknown;
  dateTo?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Searches only upcoming events. All filters are optional and combine with AND. */
export function searchEvents(params: SearchParams, now = new Date()) {
  const filter: FilterQuery<EventDocument> = {};
  const date: { $gt: Date; $gte?: Date; $lte?: Date } = { $gt: now };
  const price: { $gte?: number; $lte?: number } = {};

  if (params.name !== undefined) {
    filter.name = { $regex: escapeRegex(requireText(params.name, 'name')), $options: 'i' };
  }
  if (params.venue !== undefined) {
    filter.venue = { $regex: escapeRegex(requireText(params.venue, 'venue')), $options: 'i' };
  }
  if (params.category !== undefined) {
    if (!EVENT_CATEGORIES.includes(params.category as EventCategory)) {
      throw new AppError(400, `category must be one of: ${EVENT_CATEGORIES.join(', ')}`);
    }
    filter.category = params.category as EventCategory;
  }
  if (params.dateFrom !== undefined) date.$gte = parseDate(params.dateFrom);
  if (params.dateTo !== undefined) date.$lte = parseDate(params.dateTo);
  if (date.$gte && date.$lte && date.$gte > date.$lte) {
    throw new AppError(400, 'dateFrom must be before dateTo');
  }
  filter.date = date;

  // Query-string values arrive as text, so convert them before validating.
  if (params.minPrice !== undefined) {
    price.$gte = requireNumber(Number(params.minPrice), 'minPrice', 0);
  }
  if (params.maxPrice !== undefined) {
    price.$lte = requireNumber(Number(params.maxPrice), 'maxPrice', 0);
  }
  if (price.$gte !== undefined && price.$lte !== undefined && price.$gte > price.$lte) {
    throw new AppError(400, 'minPrice must be less than or equal to maxPrice');
  }
  if (Object.keys(price).length > 0) filter.price = price;

  return EventModel.find(filter).sort({ date: 1 });
}
