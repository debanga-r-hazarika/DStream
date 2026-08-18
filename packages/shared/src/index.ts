/**
 * DStream Shared Foundation Types & Constants
 */

export interface SystemInfo {
  appName: string;
  version: string;
  phase: string;
  environment: 'development' | 'production' | 'test';
}

export const DSTREAM_VERSION = '0.1.0';
export const DSTREAM_PHASE = 'Phase 0.1 - Foundation';
