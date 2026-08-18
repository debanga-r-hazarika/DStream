import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../app.js';
import { loadConfig } from '../config/index.js';

describe('Fastify Production SPA & Static Serving Regression Tests', () => {
  const config = loadConfig();
  const webDistPath = path.resolve(process.cwd(), 'apps/web/dist');
  const indexHtmlPath = path.join(webDistPath, 'index.html');

  let originalIndexHtmlContent: string | null = null;
  let indexHtmlExistedBeforeTest = false;

  beforeAll(() => {
    if (fs.existsSync(indexHtmlPath)) {
      indexHtmlExistedBeforeTest = true;
      originalIndexHtmlContent = fs.readFileSync(indexHtmlPath, 'utf-8');
    }
  });

  afterAll(() => {
    if (!fs.existsSync(webDistPath)) {
      fs.mkdirSync(webDistPath, { recursive: true });
    }

    if (indexHtmlExistedBeforeTest && originalIndexHtmlContent !== null) {
      fs.writeFileSync(indexHtmlPath, originalIndexHtmlContent, 'utf-8');
    }
  });

  it('1. should return 200 OK and index.html content when GET / is requested and frontend build exists', async () => {
    if (!fs.existsSync(webDistPath)) {
      fs.mkdirSync(webDistPath, { recursive: true });
    }
    fs.writeFileSync(
      indexHtmlPath,
      '<!doctype html><html><head><title>DStream Test</title></head><body><div id="root"></div></body></html>',
      'utf-8',
    );

    const { fastify } = buildApp(config);
    const response = await fastify.inject({
      method: 'GET',
      url: '/',
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.payload).toContain('<title>DStream Test</title>');
  });

  it('2. should return 200 OK and index.html for SPA client routes like /watch/:id when frontend build exists', async () => {
    if (!fs.existsSync(webDistPath)) {
      fs.mkdirSync(webDistPath, { recursive: true });
    }
    fs.writeFileSync(
      indexHtmlPath,
      '<!doctype html><html><head><title>DStream Test</title></head><body><div id="root"></div></body></html>',
      'utf-8',
    );

    const { fastify } = buildApp(config);
    const response = await fastify.inject({
      method: 'GET',
      url: '/watch/sample-media-id-123',
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.payload).toContain('<title>DStream Test</title>');
  });

  it('3. should verify API routes (/api/health, /api/media) take strict precedence over static serving', async () => {
    const { fastify } = buildApp(config);

    const healthResponse = await fastify.inject({
      method: 'GET',
      url: '/api/health',
    });
    expect(healthResponse.statusCode).toBe(200);
    const healthJson = healthResponse.json();
    expect(healthJson.status).toBe('ok');

    const mediaResponse = await fastify.inject({
      method: 'GET',
      url: '/api/media',
    });
    expect(mediaResponse.statusCode).toBe(200);
    const mediaJson = mediaResponse.json();
    expect(Array.isArray(mediaJson.items)).toBe(true);
  });

  it('4. should preserve JSON 404 error behavior for non-existent /api/* routes', async () => {
    const { fastify } = buildApp(config);
    const response = await fastify.inject({
      method: 'GET',
      url: '/api/non-existent-route',
    });

    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toContain('application/json');
    const json = response.json();
    expect(json.status).toBe('error');
    expect(json.message).toBe('Route not found');
  });

  it('5. should return clean 503 JSON response when frontend build index.html is missing on disk', async () => {
    if (fs.existsSync(indexHtmlPath)) {
      fs.unlinkSync(indexHtmlPath);
    }

    const { fastify } = buildApp(config);
    const response = await fastify.inject({
      method: 'GET',
      url: '/',
    });

    expect(response.statusCode).toBe(503);
    expect(response.headers['content-type']).toContain('application/json');
    const json = response.json();
    expect(json.status).toBe('error');
    expect(json.message).toContain('web application has not been built yet');
  });

  it('6. should serve static assets from dist directory when requested', async () => {
    if (!fs.existsSync(webDistPath)) {
      fs.mkdirSync(webDistPath, { recursive: true });
    }
    const testAssetPath = path.join(webDistPath, 'favicon.svg');
    fs.writeFileSync(testAssetPath, '<svg>test</svg>', 'utf-8');

    const { fastify } = buildApp(config);
    const response = await fastify.inject({
      method: 'GET',
      url: '/favicon.svg',
    });

    expect(response.statusCode).toBe(200);
    expect(response.payload).toBe('<svg>test</svg>');
  });

  it('7. should verify zero absolute filesystem paths are exposed in client responses or error messages', async () => {
    const { fastify } = buildApp(config);

    const res404 = await fastify.inject({ method: 'GET', url: '/api/unknown' });
    expect(res404.payload).not.toContain('D:\\');
    expect(res404.payload).not.toContain('apps\\server');

    if (fs.existsSync(indexHtmlPath)) {
      fs.unlinkSync(indexHtmlPath);
    }
    const res503 = await fastify.inject({ method: 'GET', url: '/' });
    expect(res503.payload).not.toContain('D:\\');
    expect(res503.payload).not.toContain('apps\\server');
  });
});
