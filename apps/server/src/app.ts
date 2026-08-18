import fs from 'node:fs';
import path from 'node:path';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import { ServerConfig } from '@dstream/shared';
import Fastify, { FastifyInstance } from 'fastify';
import { createMediaRoutes } from './routes/media.js';
import { healthRoutes } from './routes/health.js';
import { createStreamRoutes } from './routes/stream.js';
import { ServerStatusManager } from './services/status.js';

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

  // Register API routes
  fastify.register(healthRoutes);
  fastify.register(createMediaRoutes(config));
  fastify.register(createStreamRoutes(config));

  // Determine web static assets production directory
  const webDistPath = path.resolve(process.cwd(), 'apps/web/dist');
  const hasWebDist = fs.existsSync(webDistPath);

  if (hasWebDist) {
    fastify.register(fastifyStatic, {
      root: webDistPath,
      prefix: '/',
      wildcard: false, // Ensure API routes take strict precedence
    });
  }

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

  // Centralized 404 handler with SPA fallback for browser routes
  fastify.setNotFoundHandler((request, reply) => {
    if (
      request.method === 'GET' &&
      !request.url.startsWith('/api') &&
      hasWebDist &&
      fs.existsSync(path.join(webDistPath, 'index.html'))
    ) {
      return reply.sendFile('index.html', webDistPath);
    }

    return reply.status(404).send({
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
