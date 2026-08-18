import { DSTREAM_SERVICE_NAME, DSTREAM_VERSION, HealthResponse } from '@dstream/shared';
import { FastifyInstance, FastifyPluginAsync } from 'fastify';

export const healthRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.get('/api/health', async (): Promise<HealthResponse> => {
    return {
      status: 'ok',
      service: DSTREAM_SERVICE_NAME,
      version: DSTREAM_VERSION,
      timestamp: new Date().toISOString(),
    };
  });
};
