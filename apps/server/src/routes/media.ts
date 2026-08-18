import { MediaListResponse, ServerConfig } from '@dstream/shared';
import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { MediaRootNotFoundError, MediaScannerService } from '../services/scanner.js';

export function createMediaRoutes(config: ServerConfig): FastifyPluginAsync {
  const scannerService = new MediaScannerService(config.mediaRoot);

  return async (fastify: FastifyInstance) => {
    fastify.get('/api/media', async (_request, reply): Promise<MediaListResponse> => {
      try {
        const result = await scannerService.scan();
        return result;
      } catch (err) {
        if (err instanceof MediaRootNotFoundError) {
          fastify.log.error(`[MediaRoute] Media root not found: ${config.mediaRoot}`);
          reply.status(500);
          throw new Error('Media root directory is not accessible');
        }
        throw err;
      }
    });
  };
}
