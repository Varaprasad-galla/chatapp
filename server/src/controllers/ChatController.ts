import { FastifyRequest, FastifyReply } from 'fastify';
import { chatService } from '../services/ChatService';
import { ChatHistoryQuery } from '../types';
import { ConversationModel } from '../models/Conversation';
import { UserModel } from '../models/User';

export class ChatController {
  async getConversations(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    try {
      const userId = (request as any).userId;

      const conversations = await ConversationModel.find({
        participants: userId,
      })
        .populate({
          path: 'participants',
          select: 'username preferredLanguage isOnline',
        })
        .populate({
          path: 'lastMessage',
          select: 'originalText translations timestamp username',
        })
        .sort({ updatedAt: -1 });

      const formattedConversations = conversations.map((conv) => {
        const participants = conv.participants as any[];
        const otherUser = participants.find((p) => p._id.toString() !== userId);

        return {
          id: conv._id.toString(),
          participant: {
            id: otherUser._id.toString(),
            username: otherUser.username,
            preferredLanguage: otherUser.preferredLanguage,
            isOnline: otherUser.isOnline,
          },
          lastMessage: conv.lastMessage
            ? {
                id: (conv.lastMessage as any)._id.toString(),
                text: (conv.lastMessage as any).originalText,
                translations: (conv.lastMessage as any).translations,
                timestamp: (conv.lastMessage as any).timestamp,
                username: (conv.lastMessage as any).username,
              }
            : null,
          updatedAt: conv.updatedAt,
        };
      });

      reply.send({
        success: true,
        data: formattedConversations,
      });
    } catch (error) {
      console.error('Get conversations error:', error);
      reply.status(500).send({
        success: false,
        error: 'Failed to fetch conversations',
      });
    }
  }

  async getChatHistory(
    request: FastifyRequest<{ Querystring: ChatHistoryQuery }>,
    reply: FastifyReply
  ): Promise<void> {
    try {
      const { limit = 50, before, conversationId } = request.query;
      const userId = (request as any).userId;

      if (!conversationId) {
        reply.status(400).send({
          success: false,
          error: 'conversationId is required',
        });
        return;
      }

      const conversation = await ConversationModel.findById(conversationId);

      if (!conversation) {
        reply.status(404).send({
          success: false,
          error: 'Conversation not found',
        });
        return;
      }

      const isParticipant = conversation.participants.some(
        (p) => p.toString() === userId
      );

      if (!isParticipant) {
        reply.status(403).send({
          success: false,
          error: 'You are not a participant in this conversation',
        });
        return;
      }

      const messages = before
        ? await chatService.getMessagesBeforeTimestamp(conversationId, before, limit)
        : await chatService.getConversationMessages(conversationId, limit);

      reply.send({
        success: true,
        data: messages,
      });
    } catch (error) {
      console.error('Get chat history error:', error);
      reply.status(500).send({
        success: false,
        error: 'Failed to fetch chat history',
      });
    }
  }

  async healthCheck(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    reply.send({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  }
}

export const chatController = new ChatController();
