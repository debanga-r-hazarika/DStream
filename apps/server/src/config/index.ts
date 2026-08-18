import path from 'node:path';
import { DEFAULT_HOST, DEFAULT_MEDIA_ROOT, DEFAULT_PORT, ServerConfig } from '@dstream/shared';

export function loadConfig(env: Record<string, string | undefined> = process.env): ServerConfig {
  const portStr = env.PORT ?? String(DEFAULT_PORT);
  const port = Number.parseInt(portStr, 10);

  if (Number.isNaN(port) || port < 0 || port > 65535) {
    throw new Error(
      `Invalid server configuration: PORT must be an integer between 0 and 65535. Received: "${portStr}"`,
    );
  }

  const host = (env.HOST ?? DEFAULT_HOST).trim();
  if (!host) {
    throw new Error('Invalid server configuration: HOST cannot be empty.');
  }

  const rawMediaRoot = env.MEDIA_ROOT ?? DEFAULT_MEDIA_ROOT;
  if (!rawMediaRoot || typeof rawMediaRoot !== 'string') {
    throw new Error('Invalid server configuration: MEDIA_ROOT must be a valid path string.');
  }

  const mediaRoot = path.normalize(rawMediaRoot.trim());

  return {
    host,
    port,
    mediaRoot,
  };
}
