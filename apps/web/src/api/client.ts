import { HealthResponse, MediaItem, MediaListResponse } from '@dstream/shared';

export class ApiError extends Error {
  public statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

export async function fetchHealth(): Promise<HealthResponse> {
  try {
    const response = await fetch('/api/health');
    if (!response.ok) {
      throw new ApiError('Server health check failed', response.status);
    }
    return (await response.json()) as HealthResponse;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError('Unable to connect to DStream server');
  }
}

export async function fetchMedia(): Promise<MediaListResponse> {
  try {
    const response = await fetch('/api/media');
    if (!response.ok) {
      throw new ApiError('Failed to fetch media library', response.status);
    }
    return (await response.json()) as MediaListResponse;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError('Unable to load media library');
  }
}

export async function fetchMediaById(id: string): Promise<MediaItem | undefined> {
  const library = await fetchMedia();
  return library.items.find((item) => item.id === id);
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Number.parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function getStreamUrl(mediaId: string): string {
  return `/api/media/${encodeURIComponent(mediaId)}/stream`;
}
