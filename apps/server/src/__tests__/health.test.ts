import { describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { loadConfig } from '../config';

describe('GET /api/health Endpoint', () => {
  it('should return HTTP 200 OK with correct JSON payload structure', async () => {
    const config = loadConfig({ PORT: '8080' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: '/api/health',
    });

    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.status).toBe('ok');
    expect(body.service).toBe('dstream-server');
    expect(body.version).toBe('0.1.0');
    expect(typeof body.timestamp).toBe('string');
    expect(new Date(body.timestamp).getTime()).not.toBeNaN();
  });

  it('should return HTTP 404 for unknown endpoints', async () => {
    const config = loadConfig({ PORT: '8080' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: '/api/nonexistent',
    });

    expect(response.statusCode).toBe(404);
    const body = response.json();
    expect(body.status).toBe('error');
    expect(body.message).toBe('Route not found');
  });
});
