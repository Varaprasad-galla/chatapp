import { FastifyRequest, FastifyReply } from 'fastify';
import { UserModel } from '../models/User';

interface RegisterBody {
  username: string;
  password: string;
  preferredLanguage: string;
}

interface LoginBody {
  username: string;
  password: string;
}

/**
 * AuthController
 * Handles user authentication with password
 */
export class AuthController {
  /**
   * POST /api/auth/register
   * Create a new user account
   */
  async register(
    request: FastifyRequest<{ Body: RegisterBody }>,
    reply: FastifyReply
  ): Promise<void> {
    try {
      const { username, password, preferredLanguage } = request.body;

      if (!username || !password || !preferredLanguage) {
        reply.status(400).send({
          success: false,
          error: 'Username, password, and preferred language are required',
        });
        return;
      }

      if (password.length < 6) {
        reply.status(400).send({
          success: false,
          error: 'Password must be at least 6 characters',
        });
        return;
      }

      // Check if username already exists
      const existingUser = await UserModel.findOne({ username });
      if (existingUser) {
        reply.status(409).send({
          success: false,
          error: 'Username already exists',
        });
        return;
      }

      // Create new user (password will be hashed by pre-save hook)
      const user = new UserModel({
        username,
        passwordHash: password, // Will be hashed by pre-save hook
        preferredLanguage,
        isOnline: false,
      });
      await user.save();

      reply.send({
        success: true,
        data: {
          user: {
            id: user._id.toString(),
            username: user.username,
            preferredLanguage: user.preferredLanguage,
            isOnline: user.isOnline,
          },
        },
      });
    } catch (error: any) {
      console.error('Register error:', error);
      reply.status(500).send({
        success: false,
        error: 'Failed to register',
      });
    }
  }

  /**
   * POST /api/auth/login
   * Login with username and password
   */
  async login(
    request: FastifyRequest<{ Body: LoginBody }>,
    reply: FastifyReply
  ): Promise<void> {
    try {
      const { username, password } = request.body;

      if (!username || !password) {
        reply.status(400).send({
          success: false,
          error: 'Username and password are required',
        });
        return;
      }

      // Find user
      const user = await UserModel.findOne({ username });
      if (!user) {
        reply.status(401).send({
          success: false,
          error: 'Invalid username or password',
        });
        return;
      }

      // Verify password
      const isValidPassword = await user.comparePassword(password);
      if (!isValidPassword) {
        reply.status(401).send({
          success: false,
          error: 'Invalid username or password',
        });
        return;
      }

      reply.send({
        success: true,
        data: {
          user: {
            id: user._id.toString(),
            username: user.username,
            preferredLanguage: user.preferredLanguage,
            isOnline: user.isOnline,
          },
        },
      });
    } catch (error: any) {
      console.error('Login error:', error);
      reply.status(500).send({
        success: false,
        error: 'Failed to login',
      });
    }
  }
}

export const authController = new AuthController();
