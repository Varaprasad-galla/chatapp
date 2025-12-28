import mongoose, { Schema, Document, Types } from 'mongoose';

/**
 * FriendRequest Model
 * Represents a friend request between two users
 * Status: PENDING -> ACCEPTED/REJECTED
 */
export interface FriendRequestDocument extends Document {
  sender: Types.ObjectId;
  receiver: Types.ObjectId;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: Date;
  updatedAt: Date;
}

const friendRequestSchema = new Schema<FriendRequestDocument>(
  {
    sender: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    receiver: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'ACCEPTED', 'REJECTED'],
      default: 'PENDING',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to prevent duplicate requests
friendRequestSchema.index({ sender: 1, receiver: 1 }, { unique: true });

// Index for querying pending requests efficiently
friendRequestSchema.index({ receiver: 1, status: 1 });
friendRequestSchema.index({ sender: 1, status: 1 });

export const FriendRequestModel = mongoose.model<FriendRequestDocument>(
  'FriendRequest',
  friendRequestSchema
);
