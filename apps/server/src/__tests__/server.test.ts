import { describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { loadConfig } from '../config';

describe('Server Lifecycle & Status Manager', () => {
  it('should initialize status manager and update status transitions cleanly', () => {
    const config = loadConfig({ PORT: '8080' });
    const { statusManager } = buildApp(config);

    let status = statusManager.getStatus();
    expect(status.status).toBe('stopped');
    expect(status.port).toBe(8080);
    expect(status.mediaRoot).toBe('D:\\DStream\\Media');

    statusManager.setStatus('running');
    status = statusManager.getStatus();
    expect(status.status).toBe('running');
    expect(status.uptimeSeconds).toBeGreaterThanOrEqual(0);

    statusManager.setStatus('stopped');
    status = statusManager.getStatus();
    expect(status.status).toBe('stopped');
    expect(status.uptimeSeconds).toBe(0);
  });

  it('should start and close Fastify server cleanly on random available port', async () => {
    const config = loadConfig({ PORT: '0', HOST: '127.0.0.1' });
    const { fastify } = buildApp(config);

    const address = await fastify.listen({ host: config.host, port: 0 });
    expect(address).toBeDefined();

    const response = await fastify.inject({
      method: 'GET',
      url: '/api/health',
    });
    expect(response.statusCode).toBe(200);

    await fastify.close();
  });
});
