import cors from '@fastify/cors';
import { ServerConfig } from '@dstream/shared';
import Fastify, { FastifyInstance } from 'fastify';
import { createMediaRoutes } from './routes/media';
import { healthRoutes } from './routes/health';
import { createStreamRoutes } from './routes/stream';
import { ServerStatusManager } from './services/status';

export interface AppInstance {
  fastify: FastifyInstance;
  statusManager: ServerStatusManager;
}

export function buildApp(config: ServerConfig): AppInstance {
  const fastify = Fastify({
    logger: false,
  });

  const statusManager = new ServerStatusManager(config);

  // Enable CORS for LAN web clients
  fastify.register(cors, {
    origin: true,
  });

  // Register routes
  fastify.register(healthRoutes);
  fastify.register(createMediaRoutes(config));
  fastify.register(createStreamRoutes(config));

  // Centralized error handler (hides stack traces & internal paths from clients)
  fastify.setErrorHandler((error: Error & { statusCode?: number }, _request, reply) => {
    const statusCode =
      error.statusCode && error.statusCode >= 400 && error.statusCode < 600
        ? error.statusCode
        : 500;

    const message = error.message ?? 'An unexpected error occurred';
    const containsSystemPath =
      message.includes(':\\') || message.includes(':/') || message.includes('\\');
    const safeMessage = containsSystemPath ? 'Internal Server Error' : message;

    reply.status(statusCode).send({
      status: 'error',
      statusCode,
      message: safeMessage,
    });
  });

  // Centralized 404 handler
  fastify.setNotFoundHandler((_request, reply) => {
    reply.status(404).send({
      status: 'error',
      statusCode: 404,
      message: 'Route not found',
    });
  });

  return {
    fastify,
    statusManager,
  };
}
