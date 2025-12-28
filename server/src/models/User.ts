import mongoose, { Schema, Document, Types } from 'mongoose';
import bcrypt from 'bcryptjs';
import { User as UserType } from '../types';

/**
 * User Model
 * Core user data with password authentication and friends list
 * Friend requests are now tracked in separate FriendRequest collection
 */
export interface UserDocument extends Omit<UserType, 'id' | 'friends'>, Document {
  friends: Types.ObjectId[];
  isOnline: boolean;
  socketId?: string;
  passwordHash: string;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<UserDocument>(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    preferredLanguage: {
      type: String,
      required: true,
    },
    socketId: {
      type: String,
      index: { sparse: true },
    },
    friends: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: [],
      index: true,
    },
    isOnline: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving (if modified)
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// Index for searching users by username (case-insensitive)
userSchema.index({ username: 'text' });

export const UserModel = mongoose.model<UserDocument>('User', userSchema);
