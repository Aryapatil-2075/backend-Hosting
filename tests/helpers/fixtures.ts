import { Express } from 'express';
import { Types } from 'mongoose';
import request from 'supertest';
import { EventModel } from '../../src/models/Event';
import { UserModel } from '../../src/models/User';

const PASSWORD = 'Password@123';

export interface Session {
  token: string;
  id: string;
}

/** Registers a user, promotes them if needed, then logs in so the token carries the right role. */
export async function userSession(app: Express, email: string, role: 'user' | 'admin' = 'user'): Promise<Session> {
  await request(app).post('/api/auth/register').send({ name: 'Tester', email, password: PASSWORD });
  if (role === 'admin') {
    await UserModel.updateOne({ email }, { role: 'admin' });
  }
  const login = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  return { token: login.body.token, id: login.body.user.id };
}

export const authHeader = (session: Session) => ({ Authorization: `Bearer ${session.token}` });

export const daysFromNow = (days: number): Date => new Date(Date.now() + days * 86_400_000);

export function createEventDoc(overrides: Record<string, unknown> = {}) {
  return EventModel.create({
    eventCode: 'CON-001',
    name: 'Night Lights',
    venue: 'Mumbai Arena',
    category: 'concert',
    date: daysFromNow(10),
    price: 1500,
    seatsAvailable: 10,
    createdBy: new Types.ObjectId(),
    ...overrides,
  });
}
