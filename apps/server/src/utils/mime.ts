const MIME_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.ts': 'video/mp2t',
};

export function getMimeType(extension: string): string {
  const normalizedExt = extension.toLowerCase();
  return MIME_TYPES[normalizedExt] ?? 'application/octet-stream';
}
