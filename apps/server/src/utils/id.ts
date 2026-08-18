import crypto from 'node:crypto';

/**
 * Generates a deterministic, URL-safe ID for a media item based on its relative path.
 *
 * Strategy:
 * 1. Normalize path separators to forward slashes ('/').
 * 2. Convert path to lowercase to ensure case-insensitive consistency on Windows.
 * 3. Compute SHA-256 hash and return the hexadecimal string representation.
 */
export function generateMediaId(relativePath: string): string {
  const normalized = relativePath
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase();

  return crypto.createHash('sha256').update(normalized, 'utf8').digest('hex').substring(0, 32);
}
