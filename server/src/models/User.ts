import mongoose, { Schema, type Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import type { UserRole } from '../utils/jwt.js';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  department?: string;
  isActive: boolean;
  tokenVersion: number;
  comparePassword(candidate: string): Promise<boolean>;
  toSafeJSON(): {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    department?: string;
    isActive: boolean;
  };
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      // MAINTENANCE remains in the enum only so historical user documents can
      // still be read/saved. Legacy accounts cannot authenticate (see auth
      // middleware) and are excluded from active role pickers.
      enum: ['DOCTOR', 'STAFF', 'ADMIN', 'MAINTENANCE'],
      required: true,
      index: true,
    },
    department: { type: String, trim: true, maxlength: 120 },
    isActive: { type: Boolean, default: true, index: true },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

userSchema.methods.comparePassword = async function (
  candidate: string,
): Promise<boolean> {
  return bcrypt.compare(candidate, this.passwordHash);
};

userSchema.methods.toSafeJSON = function () {
  return {
    id: String(this._id),
    name: this.name,
    email: this.email,
    role: this.role,
    department: this.department,
    isActive: this.isActive,
  };
};

export const UserModel = mongoose.model<IUser>('User', userSchema);
