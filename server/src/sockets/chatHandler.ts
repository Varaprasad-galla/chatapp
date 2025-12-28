import { Server as SocketIOServer, Socket } from 'socket.io';
import { chatService } from '../services/ChatService';
import { JoinRoomPayload, SocketMessage, JoinConversationPayload } from '../types';
import { ConversationModel } from '../models/Conversation';

export const setupSocketHandlers = (io: SocketIOServer): void => {
  io.on('connection', (socket: Socket) => {
    console.log(`✅ Client connected: ${socket.id}`);

    socket.on('user_online', async (payload: JoinRoomPayload) => {
      const { username, preferredLanguage, userId } = payload;

      try {
        await chatService.updateUserOnlineStatus(userId, true, socket.id);

        socket.join(userId);

        socket.data.userId = userId;
        socket.data.username = username;
        socket.data.preferredLanguage = preferredLanguage;

        socket.broadcast.emit('user_status_changed', {
          userId,
          isOnline: true,
        });

        console.log(`👤 ${username} (${userId}) is online`);
      } catch (error) {
        console.error('User online error:', error);
        socket.emit('error', { message: 'Failed to set online status' });
      }
    });

    socket.on('join_conversation', async (payload: JoinConversationPayload) => {
      const { conversationId, userId } = payload;

      try {
        const conversation = await ConversationModel.findById(conversationId);

        if (!conversation) {
          socket.emit('error', { message: 'Conversation not found' });
          return;
        }

        const isParticipant = conversation.participants.some(
          (p) => p.toString() === userId
        );

        if (!isParticipant) {
          socket.emit('error', { 
            message: 'You are not a participant in this conversation' 
          });
          return;
        }

        socket.join(conversationId);

        const messages = await chatService.getConversationMessages(conversationId, 50);

        socket.emit('conversation_history', {
          conversationId,
          messages,
        });

        console.log(`� User ${userId} joined conversation ${conversationId}`);
      } catch (error) {
        console.error('Join conversation error:', error);
        socket.emit('error', { message: 'Failed to join conversation' });
      }
    });

    socket.on('leave_conversation', (payload: { conversationId: string }) => {
      const { conversationId } = payload;
      socket.leave(conversationId);
      console.log(`👋 User ${socket.data.userId} left conversation ${conversationId}`);
    });

    socket.on('send_message', async (payload: SocketMessage) => {
      try {
        const { conversationId, userId } = payload;

        const conversation = await ConversationModel.findById(conversationId);

        if (!conversation) {
          socket.emit('error', { message: 'Conversation not found' });
          return;
        }

        const isParticipant = conversation.participants.some(
          (p) => p.toString() === userId
        );

        if (!isParticipant) {
          socket.emit('error', { 
            message: 'You are not authorized to send messages in this conversation' 
          });
          return;
        }

        const message = await chatService.createAndTranslateMessage(payload);

        io.to(conversationId).emit('new_message', {
          conversationId,
          message,
        });

        const recipientId = conversation.participants.find(
          (p) => p.toString() !== userId
        );

        if (recipientId) {
          io.to(recipientId.toString()).emit('conversation_updated', {
            conversationId,
            lastMessage: message,
          });
        }

        console.log(
          `📨 Message in conversation ${conversationId} from ${payload.username}`
        );
      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('typing', (data: { conversationId: string; isTyping: boolean }) => {
      const { conversationId, isTyping } = data;
      socket.to(conversationId).emit('user_typing', {
        conversationId,
        userId: socket.data.userId,
        username: socket.data.username,
        isTyping,
      });
    });

    socket.on('friend_request_sent', (data: { targetUserId: string; requester: any }) => {
      io.to(data.targetUserId).emit('friend_request_received', {
        requester: data.requester,
      });
      console.log(`📬 Friend request from ${data.requester.username} to ${data.targetUserId}`);
    });

    socket.on('friend_request_accepted', (data: { 
      requesterId: string; 
      accepter: any; 
      conversationId: string 
    }) => {
      io.to(data.requesterId).emit('friend_request_response', {
        accepted: true,
        friend: data.accepter,
        conversationId: data.conversationId,
      });
      console.log(`✅ Friend request accepted by ${data.accepter.username}`);
    });

    socket.on('disconnect', async () => {
      const { userId, username } = socket.data;

      if (userId) {
        await chatService.setUserOffline(socket.id);

        socket.broadcast.emit('user_status_changed', {
          userId,
          isOnline: false,
        });

        console.log(`👋 ${username} (${userId}) went offline`);
      }

      console.log(`❌ Client disconnected: ${socket.id}`);
    });
  });
};
