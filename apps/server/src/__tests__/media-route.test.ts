import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { loadConfig } from '../config';

describe('GET /api/media HTTP Route Integration Tests', () => {
  let tempMediaDir: string;

  beforeEach(async () => {
    tempMediaDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dstream-media-route-test-'));
  });

  afterEach(async () => {
    if (tempMediaDir && fs.existsSync(tempMediaDir)) {
      await fs.promises.rm(tempMediaDir, { recursive: true, force: true });
    }
  });

  it('15. should return correct API response structure for discovered media items', async () => {
    await fs.promises.writeFile(path.join(tempMediaDir, 'sample.mp4'), 'test video data');

    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: '/api/media',
    });

    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body).toHaveProperty('items');
    expect(body).toHaveProperty('count');
    expect(Array.isArray(body.items)).toBe(true);

    const item = body.items[0];
    expect(item).toHaveProperty('id');
    expect(item).toHaveProperty('name', 'sample.mp4');
    expect(item).toHaveProperty('extension', '.mp4');
    expect(item).toHaveProperty('relativePath', 'sample.mp4');
    expect(item).toHaveProperty('size');
    expect(item).toHaveProperty('modifiedAt');
    expect(item).toHaveProperty('type', 'video');
  });

  it('16. should return correct media count matching items array length', async () => {
    const subFolder = path.join(tempMediaDir, 'Movies');
    await fs.promises.mkdir(subFolder, { recursive: true });
    await fs.promises.writeFile(path.join(tempMediaDir, 'video1.mp4'), 'data');
    await fs.promises.writeFile(path.join(subFolder, 'video2.mkv'), 'data');

    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: '/api/media',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.count).toBe(2);
    expect(body.items.length).toBe(2);
  });

  it('should return HTTP 200 with empty items array for empty media root', async () => {
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: '/api/media',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.items).toEqual([]);
    expect(body.count).toBe(0);
  });

  it('should handle missing media root gracefully without crashing and without leaking absolute path', async () => {
    const missingDir = path.join(tempMediaDir, 'non-existent-directory');
    const config = loadConfig({ MEDIA_ROOT: missingDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: '/api/media',
    });

    expect(response.statusCode).toBe(500);
    const body = response.json();
    expect(body.status).toBe('error');
    expect(body.message).toBe('Media root directory is not accessible');
    expect(JSON.stringify(body)).not.toContain(missingDir);
  });
});
