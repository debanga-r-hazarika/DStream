import fs from 'node:fs';
import path from 'node:path';
import { MediaItem, ServerConfig, SUPPORTED_VIDEO_EXTENSIONS } from '@dstream/shared';
import { getMimeType } from '../utils/mime.js';
import { parseByteRange, ParsedRange, RangeParseResult } from '../utils/range.js';
import { isPathWithinBoundary, isSymlinkSafe } from '../utils/security.js';
import { MediaScannerService } from './scanner.js';

export class MediaNotFoundError extends Error {
  constructor() {
    super('Media item not found');
    this.name = 'MediaNotFoundError';
  }
}

export class MediaFileNotFoundError extends Error {
  constructor() {
    super('Media file is missing on server storage');
    this.name = 'MediaFileNotFoundError';
  }
}

export class MediaAccessDeniedError extends Error {
  constructor() {
    super('Access to media file outside root boundary is denied');
    this.name = 'MediaAccessDeniedError';
  }
}

export class UnsupportedMediaTypeError extends Error {
  constructor() {
    super('Unsupported media format');
    this.name = 'UnsupportedMediaTypeError';
  }
}

export class RangeNotSatisfiableError extends Error {
  public totalSize: number;

  constructor(totalSize: number) {
    super('Requested range not satisfiable');
    this.name = 'RangeNotSatisfiableError';
    this.totalSize = totalSize;
  }
}

export class InvalidRangeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidRangeError';
  }
}

export interface StreamResult {
  stream: fs.ReadStream;
  mimeType: string;
  totalSize: number;
  isPartial: boolean;
  range?: ParsedRange;
  item: MediaItem;
}

export class MediaStreamService {
  private config: ServerConfig;
  private scanner: MediaScannerService;

  constructor(config: ServerConfig) {
    this.config = config;
    this.scanner = new MediaScannerService(config.mediaRoot);
  }

  public async getStreamInfo(mediaId: string, rangeHeader?: string): Promise<StreamResult> {
    const scanResult = await this.scanner.scan();
    const mediaItem = scanResult.items.find((item) => item.id === mediaId);

    if (!mediaItem) {
      throw new MediaNotFoundError();
    }

    const ext = mediaItem.extension.toLowerCase();
    if (!(SUPPORTED_VIDEO_EXTENSIONS as readonly string[]).includes(ext)) {
      throw new UnsupportedMediaTypeError();
    }

    const absolutePath = path.join(this.config.mediaRoot, mediaItem.relativePath);

    // Path boundary and security validation
    if (!isPathWithinBoundary(absolutePath, this.config.mediaRoot)) {
      throw new MediaAccessDeniedError();
    }

    const safeSymlink = await isSymlinkSafe(absolutePath, this.config.mediaRoot);
    if (!safeSymlink) {
      throw new MediaAccessDeniedError();
    }

    let fileStat: fs.Stats;
    try {
      fileStat = await fs.promises.stat(absolutePath);
      if (!fileStat.isFile()) {
        throw new MediaFileNotFoundError();
      }
    } catch {
      throw new MediaFileNotFoundError();
    }

    const mimeType = getMimeType(mediaItem.extension);

    if (!rangeHeader) {
      const stream = fs.createReadStream(absolutePath);
      return {
        stream,
        mimeType,
        totalSize: fileStat.size,
        isPartial: false,
        item: mediaItem,
      };
    }

    const rangeResult: RangeParseResult = parseByteRange(rangeHeader, fileStat.size);

    if (rangeResult.type === 'unsatisfiable') {
      throw new RangeNotSatisfiableError(rangeResult.totalSize);
    }

    if (rangeResult.type === 'invalid' || rangeResult.type === 'multiple_unsupported') {
      throw new InvalidRangeError(rangeResult.message);
    }

    const range = rangeResult.range;
    const stream = fs.createReadStream(absolutePath, {
      start: range.start,
      end: range.end,
    });

    return {
      stream,
      mimeType,
      totalSize: fileStat.size,
      isPartial: true,
      range,
      item: mediaItem,
    };
  }
}
