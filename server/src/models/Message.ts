import mongoose, { Schema, Document, Types } from 'mongoose';
import { Message as MessageType } from '../types';

export interface MessageDocument extends Omit<MessageType, 'id' | 'conversationId'>, Document {
  conversationId: Types.ObjectId;
}

const messageSchema = new Schema<MessageDocument>(
  {
    userId: {
      type: String,
      required: true,
    },
    username: {
      type: String,
      required: true,
    },
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    originalText: {
      type: String,
      required: true,
    },
    originalLanguage: {
      type: String,
      required: true,
    },
    translations: {
      type: Map,
      of: String,
      default: new Map(),
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ userId: 1 });
messageSchema.index({ conversationId: 1, timestamp: -1 });
messageSchema.index({ timestamp: -1 });

export const MessageModel = mongoose.model<MessageDocument>('Message', messageSchema);
