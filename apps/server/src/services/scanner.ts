import fs from 'node:fs';
import path from 'node:path';
import { MediaItem, SUPPORTED_VIDEO_EXTENSIONS } from '@dstream/shared';
import { generateMediaId } from '../utils/id.js';
import { isPathWithinBoundary, isSymlinkSafe } from '../utils/security.js';

export class MediaRootNotFoundError extends Error {
  constructor() {
    super('Media root directory is not accessible or does not exist.');
    this.name = 'MediaRootNotFoundError';
  }
}

export interface InternalMediaFile extends MediaItem {
  absolutePath: string;
}

export class MediaScannerService {
  private mediaRoot: string;

  constructor(mediaRoot: string) {
    this.mediaRoot = path.normalize(mediaRoot);
  }

  public async scan(): Promise<{ items: MediaItem[]; count: number }> {
    try {
      const rootStat = await fs.promises.stat(this.mediaRoot);
      if (!rootStat.isDirectory()) {
        throw new MediaRootNotFoundError();
      }
    } catch {
      throw new MediaRootNotFoundError();
    }

    const discoveredItems: MediaItem[] = [];
    const dirQueue: string[] = [''];

    while (dirQueue.length > 0) {
      const currentRelDir = dirQueue.shift()!;
      const currentAbsDir = path.join(this.mediaRoot, currentRelDir);

      if (!isPathWithinBoundary(currentAbsDir, this.mediaRoot)) {
        console.warn(`[MediaScanner] Skipping boundary traversal attempt: ${currentRelDir}`);
        continue;
      }

      let entries: fs.Dirent[];
      try {
        entries = await fs.promises.readdir(currentAbsDir, { withFileTypes: true });
      } catch (err) {
        console.warn(`[MediaScanner] Failed to read directory ${currentRelDir}:`, err);
        continue;
      }

      for (const entry of entries) {
        const entryRelPath = currentRelDir ? path.join(currentRelDir, entry.name) : entry.name;
        const entryAbsPath = path.join(this.mediaRoot, entryRelPath);

        // Security boundary validation
        if (!isPathWithinBoundary(entryAbsPath, this.mediaRoot)) {
          console.warn(`[MediaScanner] Skipping out-of-bounds file: ${entryRelPath}`);
          continue;
        }

        const safeSymlink = await isSymlinkSafe(entryAbsPath, this.mediaRoot);
        if (!safeSymlink) {
          console.warn(`[MediaScanner] Skipping unsafe symlink: ${entryRelPath}`);
          continue;
        }

        if (entry.isDirectory()) {
          dirQueue.push(entryRelPath);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if ((SUPPORTED_VIDEO_EXTENSIONS as readonly string[]).includes(ext)) {
            try {
              const fileStat = await fs.promises.stat(entryAbsPath);
              const normalizedRelPath = entryRelPath.replace(/\\/g, '/');

              discoveredItems.push({
                id: generateMediaId(normalizedRelPath),
                name: entry.name,
                extension: ext,
                relativePath: normalizedRelPath,
                size: fileStat.size,
                modifiedAt: fileStat.mtime.toISOString(),
                type: 'video',
              });
            } catch (err) {
              console.warn(`[MediaScanner] Failed to stat file ${entryRelPath}:`, err);
            }
          }
        }
      }
    }

    // Sort items deterministically by relativePath
    discoveredItems.sort((a, b) => a.relativePath.localeCompare(b.relativePath));

    return {
      items: discoveredItems,
      count: discoveredItems.length,
    };
  }
}
