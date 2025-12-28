import mongoose, { Schema, Document, Types } from 'mongoose';

/**
 * Conversation Model
 * Represents a private 1-on-1 chat between two friends
 * Always exactly 2 participants
 */
export interface ConversationDocument extends Document {
  participants: Types.ObjectId[];
  lastMessage: string | null;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<ConversationDocument>(
  {
    participants: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      required: true,
      validate: {
        validator: (v: Types.ObjectId[]) => v.length === 2,
        message: 'A conversation must have exactly 2 participants',
      },
    },
    lastMessage: {
      type: String,
      default: null,
      maxlength: 500,
    },
    lastMessageAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure unique conversation between two users
conversationSchema.index(
  { participants: 1 },
  {
    unique: true,
    partialFilterExpression: { participants: { $exists: true, $type: 'array' } },
  }
);

// Index for sorting conversations by most recent activity
conversationSchema.index({ lastMessageAt: -1 });

export const ConversationModel = mongoose.model<ConversationDocument>(
  'Conversation',
  conversationSchema
);
