import { ServerConfig } from '@dstream/shared';
import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import {
  InvalidRangeError,
  MediaAccessDeniedError,
  MediaFileNotFoundError,
  MediaNotFoundError,
  MediaStreamService,
  RangeNotSatisfiableError,
  UnsupportedMediaTypeError,
} from '../services/streaming.js';

export function createStreamRoutes(config: ServerConfig): FastifyPluginAsync {
  const streamService = new MediaStreamService(config);

  return async (fastify: FastifyInstance) => {
    fastify.route<{ Params: { id: string } }>({
      method: ['GET', 'HEAD'],
      url: '/api/media/:id/stream',
      handler: async (request, reply) => {
        const { id } = request.params;
        const rangeHeader = request.headers.range;
        const isHead = request.method === 'HEAD';

        try {
          const streamInfo = await streamService.getStreamInfo(id, rangeHeader);

          // Ensure stream is destroyed if client disconnects early
          request.raw.on('close', () => {
            if (!streamInfo.stream.destroyed) {
              streamInfo.stream.destroy();
            }
          });

          if (isHead) {
            // Immediately close stream for HEAD request
            streamInfo.stream.destroy();

            if (streamInfo.isPartial && streamInfo.range) {
              reply.code(206);
              reply.header('Content-Type', streamInfo.mimeType);
              reply.header('Content-Length', streamInfo.range.chunkSize);
              reply.header('Content-Range', streamInfo.range.contentRange);
              reply.header('Accept-Ranges', 'bytes');
              return reply.send();
            }

            reply.code(200);
            reply.header('Content-Type', streamInfo.mimeType);
            reply.header('Content-Length', streamInfo.totalSize);
            reply.header('Accept-Ranges', 'bytes');
            return reply.send();
          }

          if (streamInfo.isPartial && streamInfo.range) {
            reply.code(206);
            reply.header('Content-Type', streamInfo.mimeType);
            reply.header('Content-Length', streamInfo.range.chunkSize);
            reply.header('Content-Range', streamInfo.range.contentRange);
            reply.header('Accept-Ranges', 'bytes');
            return reply.send(streamInfo.stream);
          }

          reply.code(200);
          reply.header('Content-Type', streamInfo.mimeType);
          reply.header('Content-Length', streamInfo.totalSize);
          reply.header('Accept-Ranges', 'bytes');
          return reply.send(streamInfo.stream);
        } catch (err) {
          if (
            err instanceof MediaNotFoundError ||
            err instanceof MediaFileNotFoundError ||
            err instanceof MediaAccessDeniedError
          ) {
            reply.status(404);
            if (isHead) return reply.send();
            return { status: 'error', statusCode: 404, message: 'Media item not found' };
          }

          if (err instanceof UnsupportedMediaTypeError) {
            reply.status(415);
            if (isHead) return reply.send();
            return { status: 'error', statusCode: 415, message: 'Unsupported media format' };
          }

          if (err instanceof RangeNotSatisfiableError) {
            reply.status(416);
            reply.header('Content-Range', `bytes */${err.totalSize}`);
            reply.header('Accept-Ranges', 'bytes');
            if (isHead) return reply.send();
            return { status: 'error', statusCode: 416, message: 'Requested range not satisfiable' };
          }

          if (err instanceof InvalidRangeError) {
            reply.status(400);
            if (isHead) return reply.send();
            return { status: 'error', statusCode: 400, message: err.message };
          }

          throw err;
        }
      },
    });
  };
}
