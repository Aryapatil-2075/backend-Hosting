import { Document, Model, Schema, model } from 'mongoose';

export interface UserAttributes {
  name: string;
  email: string;
  passwordHash: string;
  role: 'user' | 'admin';
}

export interface UserDocument extends UserAttributes, Document {}

const userSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  { timestamps: true }
);

export const UserModel: Model<UserDocument> = model<UserDocument>('User', userSchema);
