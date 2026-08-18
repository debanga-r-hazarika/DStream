/**
 * DStream Shared Foundation Types & Constants
 */

export interface SystemInfo {
  appName: string;
  version: string;
  phase: string;
  environment: 'development' | 'production' | 'test';
}

export interface HealthResponse {
  status: 'ok' | 'error';
  service: string;
  version: string;
  timestamp: string;
}

export interface ServerConfig {
  host: string;
  port: number;
  mediaRoot: string;
}

export interface NetworkInterfaceInfo {
  name: string;
  address: string;
  family: 'IPv4' | 'IPv6';
  isVirtual: boolean;
}

export interface ServerStatusInfo {
  status: 'stopped' | 'starting' | 'running' | 'stopping' | 'error';
  version: string;
  host: string;
  port: number;
  primaryLanIp: string;
  lanUrl: string;
  availableLanIps: string[];
  mediaRoot: string;
  uptimeSeconds: number;
}

export interface MediaItem {
  id: string;
  name: string;
  extension: string;
  relativePath: string;
  size: number;
  modifiedAt: string;
  type: 'video';
}

export interface MediaListResponse {
  items: MediaItem[];
  count: number;
}

export const SUPPORTED_VIDEO_EXTENSIONS = ['.mp4', '.mkv', '.avi', '.webm', '.mov', '.ts'] as const;

export const DSTREAM_VERSION = '0.1.0';
export const DSTREAM_SERVICE_NAME = 'dstream-server';
export const DSTREAM_PHASE = 'Phase 1.4 - Functional Web Client';
export const DEFAULT_PORT = 8080;
export const DEFAULT_HOST = '0.0.0.0';
export const DEFAULT_MEDIA_ROOT = 'D:\\DStream\\Media';
