import fs from 'node:fs';
import path from 'node:path';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import { ServerConfig } from '@dstream/shared';
import Fastify, { FastifyInstance } from 'fastify';
import { healthRoutes } from './routes/health.js';
import { createMediaRoutes } from './routes/media.js';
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

  // Register API routes first to guarantee strict precedence over static serving and SPA fallback
  fastify.register(healthRoutes);
  fastify.register(createMediaRoutes(config));
  fastify.register(createStreamRoutes(config));

  // Determine static root directory and ensure it exists safely for @fastify/static registration
  const webDistPath = path.resolve(process.cwd(), 'apps/web/dist');
  if (!fs.existsSync(webDistPath)) {
    fs.mkdirSync(webDistPath, { recursive: true });
  }

  // Register static file plugin for asset serving
  fastify.register(fastifyStatic, {
    root: webDistPath,
    prefix: '/',
    wildcard: true,
  });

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

    return reply.status(statusCode).send({
      status: 'error',
      statusCode,
      message: safeMessage,
    });
  });

  // Centralized 404 handler with dynamic SPA fallback for non-API browser routes
  fastify.setNotFoundHandler((request, reply) => {
    // Preserve strict API 404 behavior for all /api/* routes
    if (request.url.startsWith('/api')) {
      return reply.status(404).send({
        status: 'error',
        statusCode: 404,
        message: 'Route not found',
      });
    }

    // Dynamic request-time check for index.html existence
    const indexHtmlPath = path.join(webDistPath, 'index.html');
    const hasIndexHtml = fs.existsSync(indexHtmlPath);

    if (request.method === 'GET' && hasIndexHtml) {
      return reply.sendFile('index.html', webDistPath);
    }

    if (request.method === 'GET') {
      return reply.status(503).send({
        status: 'error',
        statusCode: 503,
        message:
          'The DStream web application has not been built yet. Please run "npm run build" to compile the web client.',
      });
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
