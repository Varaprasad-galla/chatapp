import { FastifyInstance } from 'fastify';
import { chatController } from '../controllers/ChatController';
import { friendController } from '../controllers/FriendController';
import { userController } from '../controllers/UserController';
import { authController } from '../controllers/AuthController';

export const registerRoutes = async (fastify: FastifyInstance): Promise<void> => {
  // Health check
  fastify.get('/health', chatController.healthCheck.bind(chatController));

  // Auth
  fastify.post('/api/auth/register', authController.register.bind(authController));
  fastify.post('/api/auth/login', authController.login.bind(authController));

  // Conversations
  fastify.get('/api/conversations', friendController.getConversations.bind(friendController));
  
  // Messages
  fastify.get('/api/messages', chatController.getChatHistory.bind(chatController));

  // Friend Requests
  fastify.post('/api/friends/request', friendController.sendFriendRequest.bind(friendController));
  
  fastify.put('/api/friends/request/:requestId', friendController.respondToFriendRequest.bind(friendController));
  
  fastify.get('/api/friends/requests', friendController.getPendingRequests.bind(friendController));

  // User Search
  fastify.get('/api/users/search', userController.searchUsers.bind(userController));
  
  fastify.get('/api/users/:userId', userController.getUserProfile.bind(userController));
};
