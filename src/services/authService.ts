import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../errors/AppError';
import { UserDocument, UserModel } from '../models/User';
import { requireText } from '../utils/validation';

const SALT_ROUNDS = 10;
const TOKEN_TTL = '1h';
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export interface AuthResult {
  token: string;
  user: { id: string; name: string; email: string; role: string };
}

function signToken(user: UserDocument): string {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: TOKEN_TTL });
}

function toPublicUser(user: UserDocument): AuthResult['user'] {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function register(input: { name?: unknown; email?: unknown; password?: unknown }): Promise<AuthResult> {
  const name = requireText(input.name, 'name');
  const email = requireText(input.email, 'email').toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    throw new AppError(400, 'email is invalid');
  }
  if (typeof input.password !== 'string' || input.password.length < 8) {
    throw new AppError(400, 'password must be at least 8 characters');
  }
  if (await UserModel.exists({ email })) {
    throw new AppError(409, 'email is already registered');
  }

  const passwordHash = await bcryptjs.hash(input.password, SALT_ROUNDS);
  const user = await UserModel.create({ name, email, passwordHash, role: 'user' });
  return { token: signToken(user), user: toPublicUser(user) };
}

export async function login(email: unknown, password: unknown): Promise<AuthResult> {
  const invalid = new AppError(401, 'invalid email or password');
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw invalid;
  }

  const user = await UserModel.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcryptjs.compare(password, user.passwordHash))) {
    throw invalid;
  }
  return { token: signToken(user), user: toPublicUser(user) };
}
