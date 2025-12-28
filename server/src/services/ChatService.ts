import { MessageModel } from '../models/Message';
import { UserModel } from '../models/User';
import { ConversationModel } from '../models/Conversation';
import { translationService } from './TranslationService';
import { Message, SocketMessage } from '../types';
import mongoose from 'mongoose';

export class ChatService {
  async createAndTranslateMessage(
    socketMessage: SocketMessage
  ): Promise<Message> {
    const { text, userId, username, language, conversationId } = socketMessage;

    if (!conversationId) {
      throw new Error('conversationId is required');
    }

    // Get the conversation to find participants and their languages
    const conversation = await ConversationModel.findById(conversationId);
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    // Get the other participant's language
    const otherParticipantId = conversation.participants.find(
      (p) => p.toString() !== userId
    );

    let targetLanguages: string[] = [];
    
    if (otherParticipantId) {
      const otherUser = await UserModel.findById(otherParticipantId);
      if (otherUser && otherUser.preferredLanguage !== language) {
        targetLanguages = [otherUser.preferredLanguage];
      }
    }

    const messageDoc = new MessageModel({
      userId,
      username,
      conversationId: new mongoose.Types.ObjectId(conversationId),
      originalText: text,
      originalLanguage: language,
      translations: new Map([[language, text]]),
      timestamp: new Date(),
      status: 'pending',
    });

    await messageDoc.save();

    // Update conversation's lastMessage as string (for sidebar preview)
    await ConversationModel.findByIdAndUpdate(conversationId, {
      lastMessage: text.substring(0, 100), // Truncate for preview
      lastMessageAt: new Date(),
    });

    // Only translate if needed (other user has different language)
    if (targetLanguages.length > 0) {
      try {
        const translations = await translationService.translateToMultipleLanguages(
          text,
          language,
          targetLanguages
        );

        messageDoc.translations = translations as any;
        messageDoc.status = 'sent';
        await messageDoc.save();
      } catch (error) {
        console.error('Translation failed:', error);
        // Keep original text as fallback
        messageDoc.status = 'sent';
        await messageDoc.save();
      }
    } else {
      // No translation needed - same language
      messageDoc.status = 'sent';
      await messageDoc.save();
    }

    return this.formatMessage(messageDoc);
  }

  async getConversationMessages(
    conversationId: string,
    limit: number = 50
  ): Promise<Message[]> {
    const messages = await MessageModel.find({ conversationId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    return messages.reverse().map(this.formatMessage);
  }

  async getMessagesBeforeTimestamp(
    conversationId: string,
    timestamp: Date,
    limit: number = 50
  ): Promise<Message[]> {
    const messages = await MessageModel.find({
      conversationId,
      timestamp: { $lt: timestamp },
    })
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    return messages.reverse().map(this.formatMessage);
  }

  async updateUserOnlineStatus(
    userId: string,
    isOnline: boolean,
    socketId?: string
  ): Promise<void> {
    const update: any = { isOnline };
    if (socketId !== undefined) {
      update.socketId = socketId;
    }
    await UserModel.findByIdAndUpdate(userId, update);
  }

  async setUserOffline(socketId: string): Promise<void> {
    await UserModel.findOneAndUpdate(
      { socketId },
      { isOnline: false, $unset: { socketId: '' } }
    );
  }

  private formatMessage(doc: any): Message {
    const translationsObj: Record<string, string> = {};

    if (doc.translations instanceof Map) {
      doc.translations.forEach((value: string, key: string) => {
        translationsObj[key] = value;
      });
    } else if (doc.translations) {
      Object.assign(translationsObj, doc.translations);
    }

    return {
      id: doc._id.toString(),
      userId: doc.userId,
      username: doc.username,
      conversationId: doc.conversationId?.toString(),
      originalText: doc.originalText,
      originalLanguage: doc.originalLanguage,
      translations: translationsObj,
      timestamp: doc.timestamp,
      status: doc.status,
    };
  }
}

export const chatService = new ChatService();
