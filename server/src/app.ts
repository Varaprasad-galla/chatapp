import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketIOServer } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import { env } from './config/env';
import { connectDatabase } from './config/database';
import { registerRoutes } from './routes';
import { setupSocketHandlers } from './sockets/chatHandler';

const startServer = async (): Promise<void> => {
  const fastify = Fastify({
    logger: {
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
  });

  // Allow multiple CORS origins for development
  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    env.CORS_ORIGIN,
  ];

  await fastify.register(cors, {
    origin: allowedOrigins,
    credentials: true,
  });

  // Middleware to extract user ID from headers
  fastify.addHook('preHandler', async (request) => {
    const userId = request.headers['x-user-id'];
    if (userId && typeof userId === 'string') {
      (request as any).userId = userId;
    }
  });

  await registerRoutes(fastify);

  await connectDatabase();

  await fastify.listen({
    port: env.PORT,
    host: '0.0.0.0',
  });

  const io = new SocketIOServer(fastify.server, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  try {
    const pubClient = createClient({
      socket: {
        host: env.REDIS_HOST,
        port: env.REDIS_PORT,
      },
    });
    
    const subClient = pubClient.duplicate();

    await Promise.all([pubClient.connect(), subClient.connect()]);

    io.adapter(createAdapter(pubClient, subClient));
    
    console.log('✅ Redis adapter configured');
  } catch (error) {
    console.warn('⚠️  Redis not available, running without adapter:', error);
  }

  setupSocketHandlers(io);

  console.log(`🚀 Server running on port ${env.PORT}`);
  console.log(`🌐 CORS enabled for: ${env.CORS_ORIGIN}`);
};

startServer().catch((error) => {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
});
