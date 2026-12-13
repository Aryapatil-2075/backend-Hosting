import { Document, Model, Schema, Types, model } from 'mongoose';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventAttributes {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  date: Date;
  price: number;
  seatsAvailable: number;
  createdBy: Types.ObjectId;
}

export interface EventDocument extends EventAttributes, Document {}

const eventSchema = new Schema<EventDocument>(
  {
    eventCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: [...EVENT_CATEGORIES] },
    date: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

eventSchema.index({ date: 1 });
eventSchema.index({ category: 1 });

export const EventModel: Model<EventDocument> = model<EventDocument>('Event', eventSchema);
