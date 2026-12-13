/// <reference path="../types/express.d.ts" />
import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import { requireAdmin, requireAuth } from '../middleware/authMiddleware';
import { bookTickets } from '../services/bookingService';
import * as eventService from '../services/eventService';

export const eventRouter = Router();

eventRouter.get('/', asyncHandler(async (_req, res) => {
  res.json(await eventService.listUpcomingEvents());
}));

eventRouter.get('/search', asyncHandler(async (req, res) => {
  res.json(await eventService.searchEvents(req.query));
}));

eventRouter.post('/', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const event = await eventService.createEvent(req.body ?? {}, req.auth!.userId);
  res.status(201).json(event);
}));

eventRouter.put('/:id', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  res.json(await eventService.updateEvent(req.params.id, req.body ?? {}));
}));

eventRouter.delete('/:id', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  await eventService.deleteEvent(req.params.id);
  res.status(204).end();
}));

eventRouter.post('/:id/add-seats', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  res.json(await eventService.addSeats(req.params.id, req.body?.seats));
}));

eventRouter.post('/:id/book', requireAuth, asyncHandler(async (req, res) => {
  const booking = await bookTickets(req.params.id, req.auth!.userId, req.body?.tickets);
  res.status(201).json(booking);
}));
