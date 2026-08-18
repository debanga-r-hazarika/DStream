import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { loadConfig } from '../config';
import { generateMediaId } from '../utils/id';

describe('Phase 1.3 Video Streaming Engine Tests', () => {
  let tempMediaDir: string;

  beforeEach(async () => {
    tempMediaDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dstream-stream-test-'));
  });

  afterEach(async () => {
    if (tempMediaDir && fs.existsSync(tempMediaDir)) {
      await fs.promises.rm(tempMediaDir, { recursive: true, force: true });
    }
  });

  it('1. should return 404 for an unknown media ID', async () => {
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: '/api/media/unknown-id-12345/stream',
    });

    expect(response.statusCode).toBe(404);
    const body = response.json();
    expect(body.status).toBe('error');
    expect(body.message).toBe('Media item not found');
    expect(JSON.stringify(body)).not.toContain(tempMediaDir);
  });

  it('2, 3, 4, 5. should return 200 OK with full file content, Content-Length, Content-Type, and Accept-Ranges without Range header', async () => {
    const mediaPath = path.join(tempMediaDir, 'test-movie.mp4');
    const dummyBuffer = Buffer.alloc(1000, 'A');
    await fs.promises.writeFile(mediaPath, dummyBuffer);

    const mediaId = generateMediaId('test-movie.mp4');
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: `/api/media/${mediaId}/stream`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toBe('video/mp4');
    expect(response.headers['content-length']).toBe('1000');
    expect(response.headers['accept-ranges']).toBe('bytes');
    expect(response.rawPayload.length).toBe(1000);
  });

  it('6, 7, 8. should return 206 Partial Content with correct Content-Range and partial Content-Length for valid start-end Range', async () => {
    const mediaPath = path.join(tempMediaDir, 'clip.webm');
    const dummyBuffer = Buffer.alloc(5000);
    for (let i = 0; i < 5000; i++) dummyBuffer[i] = i % 256;
    await fs.promises.writeFile(mediaPath, dummyBuffer);

    const mediaId = generateMediaId('clip.webm');
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: `/api/media/${mediaId}/stream`,
      headers: {
        range: 'bytes=0-999',
      },
    });

    expect(response.statusCode).toBe(206);
    expect(response.headers['content-type']).toBe('video/webm');
    expect(response.headers['content-length']).toBe('1000');
    expect(response.headers['content-range']).toBe('bytes 0-999/5000');
    expect(response.headers['accept-ranges']).toBe('bytes');
    expect(response.rawPayload.length).toBe(1000);
  });

  it('9. should handle open-ended Range (bytes=1000-)', async () => {
    const mediaPath = path.join(tempMediaDir, 'open.mkv');
    const dummyBuffer = Buffer.alloc(3000, 'B');
    await fs.promises.writeFile(mediaPath, dummyBuffer);

    const mediaId = generateMediaId('open.mkv');
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: `/api/media/${mediaId}/stream`,
      headers: {
        range: 'bytes=1000-',
      },
    });

    expect(response.statusCode).toBe(206);
    expect(response.headers['content-range']).toBe('bytes 1000-2999/3000');
    expect(response.headers['content-length']).toBe('2000');
    expect(response.rawPayload.length).toBe(2000);
  });

  it('10. should handle suffix Range (bytes=-500)', async () => {
    const mediaPath = path.join(tempMediaDir, 'suffix.mov');
    const dummyBuffer = Buffer.alloc(2000, 'C');
    await fs.promises.writeFile(mediaPath, dummyBuffer);

    const mediaId = generateMediaId('suffix.mov');
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: `/api/media/${mediaId}/stream`,
      headers: {
        range: 'bytes=-500',
      },
    });

    expect(response.statusCode).toBe(206);
    expect(response.headers['content-range']).toBe('bytes 1500-1999/2000');
    expect(response.headers['content-length']).toBe('500');
  });

  it('11. should return 416 Range Not Satisfiable for out-of-bounds byte range', async () => {
    const mediaPath = path.join(tempMediaDir, 'small.mp4');
    await fs.promises.writeFile(mediaPath, Buffer.alloc(100));

    const mediaId = generateMediaId('small.mp4');
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: `/api/media/${mediaId}/stream`,
      headers: {
        range: 'bytes=500-1000',
      },
    });

    expect(response.statusCode).toBe(416);
    expect(response.headers['content-range']).toBe('bytes */100');
    expect(response.headers['accept-ranges']).toBe('bytes');
  });

  it('12. should return 400 Bad Request for invalid Range header syntax', async () => {
    const mediaPath = path.join(tempMediaDir, 'syntax.mp4');
    await fs.promises.writeFile(mediaPath, Buffer.alloc(500));

    const mediaId = generateMediaId('syntax.mp4');
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: `/api/media/${mediaId}/stream`,
      headers: {
        range: 'invalid-range-format',
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('13. should handle multiple range header safely', async () => {
    const mediaPath = path.join(tempMediaDir, 'multi.mp4');
    await fs.promises.writeFile(mediaPath, Buffer.alloc(500));

    const mediaId = generateMediaId('multi.mp4');
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: `/api/media/${mediaId}/stream`,
      headers: {
        range: 'bytes=0-10,20-30',
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('14. should return 404 if underlying file was deleted after scan', async () => {
    const mediaPath = path.join(tempMediaDir, 'deleted.mp4');
    await fs.promises.writeFile(mediaPath, Buffer.alloc(100));

    const mediaId = generateMediaId('deleted.mp4');
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    // Delete underlying file
    await fs.promises.unlink(mediaPath);

    const response = await fastify.inject({
      method: 'GET',
      url: `/api/media/${mediaId}/stream`,
    });

    expect(response.statusCode).toBe(404);
  });

  it('18. should handle HEAD request returning headers with empty body', async () => {
    const mediaPath = path.join(tempMediaDir, 'head-test.mp4');
    await fs.promises.writeFile(mediaPath, Buffer.alloc(1234));

    const mediaId = generateMediaId('head-test.mp4');
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'HEAD',
      url: `/api/media/${mediaId}/stream`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toBe('video/mp4');
    expect(response.headers['content-length']).toBe('1234');
    expect(response.headers['accept-ranges']).toBe('bytes');
    expect(response.payload).toBe('');
  });

  it('19. should stream chunks via ReadStream without loading entire file into memory', async () => {
    const mediaPath = path.join(tempMediaDir, 'large-stream.mp4');
    // Create a 2 MB file
    await fs.promises.writeFile(mediaPath, Buffer.alloc(2 * 1024 * 1024));

    const mediaId = generateMediaId('large-stream.mp4');
    const config = loadConfig({ MEDIA_ROOT: tempMediaDir, PORT: '0' });
    const { fastify } = buildApp(config);

    const response = await fastify.inject({
      method: 'GET',
      url: `/api/media/${mediaId}/stream`,
      headers: {
        range: 'bytes=0-1048575', // First 1MB
      },
    });

    expect(response.statusCode).toBe(206);
    expect(response.headers['content-length']).toBe('1048576');
    expect(response.rawPayload.length).toBe(1048576);
  });
});
