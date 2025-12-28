import { FastifyRequest, FastifyReply } from 'fastify';
import { UserModel } from '../models/User';

interface SearchUsersQuery {
  query: string;
  limit?: number;
}

export class UserController {
  async searchUsers(
    request: FastifyRequest<{ Querystring: SearchUsersQuery }>,
    reply: FastifyReply
  ): Promise<void> {
    try {
      const { query, limit = 10 } = request.query;
      const currentUserId = (request as any).userId;

      if (!query || query.trim().length < 2) {
        reply.status(400).send({
          success: false,
          error: 'Search query must be at least 2 characters',
        });
        return;
      }

      const users = await UserModel.find({
        username: { $regex: query, $options: 'i' },
        _id: { $ne: currentUserId },
      })
        .select('username preferredLanguage isOnline')
        .limit(Number(limit));

      const results = users.map((user) => ({
        id: user._id.toString(),
        username: user.username,
        preferredLanguage: user.preferredLanguage,
        isOnline: user.isOnline,
      }));

      reply.send({
        success: true,
        data: results,
      });
    } catch (error) {
      console.error('Search users error:', error);
      reply.status(500).send({
        success: false,
        error: 'Failed to search users',
      });
    }
  }

  async getUserProfile(
    request: FastifyRequest<{ Params: { userId: string } }>,
    reply: FastifyReply
  ): Promise<void> {
    try {
      const { userId } = request.params;

      const user = await UserModel.findById(userId).select(
        'username preferredLanguage isOnline'
      );

      if (!user) {
        reply.status(404).send({
          success: false,
          error: 'User not found',
        });
        return;
      }

      reply.send({
        success: true,
        data: {
          id: user._id.toString(),
          username: user.username,
          preferredLanguage: user.preferredLanguage,
          isOnline: user.isOnline,
        },
      });
    } catch (error) {
      console.error('Get user profile error:', error);
      reply.status(500).send({
        success: false,
        error: 'Failed to fetch user profile',
      });
    }
  }
}

export const userController = new UserController();
