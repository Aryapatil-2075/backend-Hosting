/// <reference path="../types/express.d.ts" />
import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import { requireAuth } from '../middleware/authMiddleware';
import { cancelBooking, listUserBookings } from '../services/bookingService';

export const bookingRouter = Router();

bookingRouter.get('/me', requireAuth, asyncHandler(async (req, res) => {
  res.json(await listUserBookings(req.auth!.userId));
}));

bookingRouter.post('/:id/cancel', requireAuth, asyncHandler(async (req, res) => {
  res.json(await cancelBooking(req.params.id, req.auth!.userId));
}));
