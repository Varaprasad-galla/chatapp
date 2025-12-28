import { FastifyRequest, FastifyReply } from 'fastify';
import { UserModel } from '../models/User';
import { FriendRequestModel } from '../models/FriendRequest';
import { ConversationModel } from '../models/Conversation';
import mongoose from 'mongoose';

interface SendFriendRequestBody {
  targetUsername: string;
}

interface RespondToRequestParams {
  requestId: string;
}

/**
 * FriendController
 * Handles friend request lifecycle and friend management
 */
export class FriendController {
  /**
   * POST /friends/request
   * Send a friend request to another user by username
   */
  async sendFriendRequest(
    request: FastifyRequest<{ Body: SendFriendRequestBody }>,
    reply: FastifyReply
  ): Promise<void> {
    try {
      const { targetUsername } = request.body;
      const userId = (request as any).userId;

      if (!targetUsername) {
        reply.status(400).send({
          success: false,
          error: 'Target username is required',
        });
        return;
      }

      // Find target user
      const targetUser = await UserModel.findOne({ username: targetUsername });

      if (!targetUser) {
        reply.status(404).send({
          success: false,
          error: 'User not found',
        });
        return;
      }

      // Cannot send request to yourself
      if (targetUser._id.toString() === userId) {
        reply.status(400).send({
          success: false,
          error: 'Cannot send friend request to yourself',
        });
        return;
      }

      const currentUser = await UserModel.findById(userId);

      // Check if already friends
      const alreadyFriends = currentUser?.friends.some(
        (friendId) => friendId.toString() === targetUser._id.toString()
      );

      if (alreadyFriends) {
        reply.status(400).send({
          success: false,
          error: 'Already friends with this user',
        });
        return;
      }

      // Check for existing pending request
      const existingRequest = await FriendRequestModel.findOne({
        $or: [
          { sender: userId, receiver: targetUser._id, status: 'PENDING' },
          { sender: targetUser._id, receiver: userId, status: 'PENDING' },
        ],
      });

      if (existingRequest) {
        reply.status(400).send({
          success: false,
          error: 'Friend request already pending',
        });
        return;
      }

      // Create new friend request
      const friendRequest = new FriendRequestModel({
        sender: new mongoose.Types.ObjectId(userId),
        receiver: targetUser._id,
        status: 'PENDING',
      });

      await friendRequest.save();

      reply.send({
        success: true,
        message: 'Friend request sent successfully',
        data: {
          requestId: friendRequest._id.toString(),
          targetUser: {
            id: targetUser._id.toString(),
            username: targetUser.username,
            preferredLanguage: targetUser.preferredLanguage,
          },
        },
      });
    } catch (error) {
      console.error('Send friend request error:', error);
      reply.status(500).send({
        success: false,
        error: 'Failed to send friend request',
      });
    }
  }

  /**
   * PUT /friends/request/:requestId
   * Accept or reject a friend request
   * Query param: action=accept|reject
   */
  async respondToFriendRequest(
    request: FastifyRequest<{
      Params: RespondToRequestParams;
      Querystring: { action: 'accept' | 'reject' };
    }>,
    reply: FastifyReply
  ): Promise<void> {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const { requestId } = request.params;
      const { action } = request.query;
      const userId = (request as any).userId;

      if (!action || !['accept', 'reject'].includes(action)) {
        reply.status(400).send({
          success: false,
          error: 'Invalid action. Use action=accept or action=reject',
        });
        return;
      }

      // Find the friend request
      const friendRequest = await FriendRequestModel.findById(requestId).session(session);

      if (!friendRequest) {
        await session.abortTransaction();
        reply.status(404).send({
          success: false,
          error: 'Friend request not found',
        });
        return;
      }

      // Verify user is the receiver
      if (friendRequest.receiver.toString() !== userId) {
        await session.abortTransaction();
        reply.status(403).send({
          success: false,
          error: 'Not authorized to respond to this request',
        });
        return;
      }

      // Check if already responded
      if (friendRequest.status !== 'PENDING') {
        await session.abortTransaction();
        reply.status(400).send({
          success: false,
          error: `Request already ${friendRequest.status.toLowerCase()}`,
        });
        return;
      }

      if (action === 'reject') {
        // Just update status to REJECTED
        friendRequest.status = 'REJECTED';
        await friendRequest.save({ session });
        await session.commitTransaction();

        reply.send({
          success: true,
          message: 'Friend request rejected',
        });
        return;
      }

      // ACCEPT logic
      friendRequest.status = 'ACCEPTED';

      // Add each user to the other's friends list
      const [receiver, sender] = await Promise.all([
        UserModel.findById(userId).session(session),
        UserModel.findById(friendRequest.sender).session(session),
      ]);

      if (!receiver || !sender) {
        await session.abortTransaction();
        reply.status(404).send({
          success: false,
          error: 'User not found',
        });
        return;
      }

      receiver.friends.push(sender._id);
      sender.friends.push(receiver._id);

      // Create conversation immediately
      const participantIds = [receiver._id, sender._id].sort((a, b) =>
        a.toString().localeCompare(b.toString())
      );

      let conversation = await ConversationModel.findOne({
        participants: { $all: participantIds },
      }).session(session);

      if (!conversation) {
        conversation = new ConversationModel({
          participants: participantIds,
          lastMessage: null,
          lastMessageAt: null,
        });
        await conversation.save({ session });
      }

      // Save all changes
      await Promise.all([
        friendRequest.save({ session }),
        receiver.save({ session }),
        sender.save({ session }),
      ]);

      await session.commitTransaction();

      reply.send({
        success: true,
        message: 'Friend request accepted',
        data: {
          friend: {
            id: sender._id.toString(),
            username: sender.username,
            preferredLanguage: sender.preferredLanguage,
            isOnline: sender.isOnline,
          },
          conversationId: conversation._id.toString(),
        },
      });
    } catch (error) {
      await session.abortTransaction();
      console.error('Respond to friend request error:', error);
      reply.status(500).send({
        success: false,
        error: 'Failed to respond to friend request',
      });
    } finally {
      session.endSession();
    }
  }

  /**
   * GET /friends/requests
   * Get all pending incoming friend requests
   */
  async getPendingRequests(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    try {
      const userId = (request as any).userId;

      const requests = await FriendRequestModel.find({
        receiver: userId,
        status: 'PENDING',
      })
        .populate('sender', 'username preferredLanguage isOnline')
        .sort({ createdAt: -1 })
        .lean();

      const formattedRequests = requests.map((req: any) => ({
        id: req._id.toString(),
        username: req.sender.username,
        preferredLanguage: req.sender.preferredLanguage,
        isOnline: req.sender.isOnline,
        senderId: req.sender._id.toString(),
        requestedAt: req.createdAt,
      }));

      reply.send({
        success: true,
        data: formattedRequests,
      });
    } catch (error) {
      console.error('Get pending requests error:', error);
      reply.status(500).send({
        success: false,
        error: 'Failed to fetch pending requests',
      });
    }
  }

  /**
   * GET /conversations
   * Get all conversations for current user
   * Sorted by most recent activity
   */
  async getConversations(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    try {
      const userId = (request as any).userId;

      const conversations = await ConversationModel.find({
        participants: userId,
      })
        .populate('participants', 'username preferredLanguage isOnline')
        .sort({ lastMessageAt: -1, updatedAt: -1 })
        .lean();

      const formattedConversations = conversations
        .map((conv: any) => {
          // Get the other participant (not current user)
          const otherParticipant = conv.participants.find(
            (p: any) => p._id.toString() !== userId
          );

          // Skip if no other participant found
          if (!otherParticipant) {
            console.warn('No other participant found for conversation:', conv._id);
            return null;
          }

          return {
            id: conv._id.toString(),
            participant: {
              id: otherParticipant._id.toString(),
              username: otherParticipant.username,
              preferredLanguage: otherParticipant.preferredLanguage,
              isOnline: otherParticipant.isOnline || false,
            },
            lastMessage: conv.lastMessage || null,
            lastMessageAt: conv.lastMessageAt || null,
            updatedAt: conv.updatedAt,
          };
        })
        .filter(Boolean); // Remove null entries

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
}

export const friendController = new FriendController();
