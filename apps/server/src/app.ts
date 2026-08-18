import cors from '@fastify/cors';
import { ServerConfig } from '@dstream/shared';
import Fastify, { FastifyInstance } from 'fastify';
import { healthRoutes } from './routes/health';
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

  // Centralized error handler (hides stack traces & internal paths from clients)
  fastify.setErrorHandler((error: Error & { statusCode?: number }, _request, reply) => {
    const statusCode =
      error.statusCode && error.statusCode >= 400 && error.statusCode < 600
        ? error.statusCode
        : 500;

    reply.status(statusCode).send({
      status: 'error',
      statusCode,
      message: statusCode === 500 ? 'Internal Server Error' : error.message,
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
