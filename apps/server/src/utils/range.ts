export interface ParsedRange {
  start: number;
  end: number;
  chunkSize: number;
  totalSize: number;
  contentRange: string;
}

export type RangeParseResult =
  | { type: 'success'; range: ParsedRange }
  | { type: 'unsatisfiable'; totalSize: number }
  | { type: 'invalid'; message: string }
  | { type: 'multiple_unsupported'; message: string };

export function parseByteRange(
  rangeHeader: string | undefined,
  fileSize: number,
): RangeParseResult {
  if (!rangeHeader || typeof rangeHeader !== 'string') {
    return { type: 'invalid', message: 'Missing or invalid Range header' };
  }

  const trimmed = rangeHeader.trim();
  if (!trimmed.startsWith('bytes=')) {
    return { type: 'invalid', message: 'Range header must specify bytes unit' };
  }

  const rangeSpec = trimmed.substring(6).trim();

  if (rangeSpec.includes(',')) {
    return {
      type: 'multiple_unsupported',
      message: 'Multiple byte ranges are not supported.',
    };
  }

  const dashIndex = rangeSpec.indexOf('-');
  if (dashIndex === -1) {
    return { type: 'invalid', message: 'Invalid byte range syntax' };
  }

  const startStr = rangeSpec.substring(0, dashIndex).trim();
  const endStr = rangeSpec.substring(dashIndex + 1).trim();

  let start: number;
  let end: number;

  if (startStr === '' && endStr === '') {
    return { type: 'invalid', message: 'Invalid empty byte range' };
  }

  if (startStr === '') {
    // Suffix range: bytes=-500 (final 500 bytes)
    const suffixLength = Number.parseInt(endStr, 10);
    if (Number.isNaN(suffixLength) || suffixLength <= 0) {
      return { type: 'invalid', message: 'Invalid suffix byte range length' };
    }
    start = Math.max(0, fileSize - suffixLength);
    end = fileSize - 1;
  } else if (endStr === '') {
    // Open-ended range: bytes=1000-
    start = Number.parseInt(startStr, 10);
    if (Number.isNaN(start) || start < 0) {
      return { type: 'invalid', message: 'Invalid start byte offset' };
    }
    end = fileSize - 1;
  } else {
    // Explicit range: bytes=0-499
    start = Number.parseInt(startStr, 10);
    end = Number.parseInt(endStr, 10);
    if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || end < 0) {
      return { type: 'invalid', message: 'Range offsets must be non-negative integers' };
    }
  }

  if (fileSize === 0 || start >= fileSize || start > end) {
    return { type: 'unsatisfiable', totalSize: fileSize };
  }

  // Cap end at fileSize - 1
  if (end >= fileSize) {
    end = fileSize - 1;
  }

  const chunkSize = end - start + 1;
  const contentRange = `bytes ${start}-${end}/${fileSize}`;

  return {
    type: 'success',
    range: {
      start,
      end,
      chunkSize,
      totalSize: fileSize,
      contentRange,
    },
  };
}
