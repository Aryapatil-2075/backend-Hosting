import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import * as authService from '../services/authService';

export const authRouter = Router();

authRouter.post('/register', asyncHandler(async (req, res) => {
  const result = await authService.register(req.body ?? {});
  res.status(201).json(result);
}));

authRouter.post('/login', asyncHandler(async (req, res) => {
  const result = await authService.login(req.body?.email, req.body?.password);
  res.status(200).json(result);
}));
