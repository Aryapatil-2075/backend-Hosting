import { Types } from 'mongoose';
import { AppError } from '../errors/AppError';

export function requireText(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new AppError(400, `${field} is required`);
  }
  return value.trim();
}

export function requireNumber(value: unknown, field: string, min: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min) {
    throw new AppError(400, `${field} must be a number of at least ${min}`);
  }
  return value;
}

export function requireInteger(value: unknown, field: string, min: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
    throw new AppError(400, `${field} must be a whole number of at least ${min}`);
  }
  return value;
}

export function requireObjectId(id: string, notFoundMessage: string): void {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, notFoundMessage);
  }
}
