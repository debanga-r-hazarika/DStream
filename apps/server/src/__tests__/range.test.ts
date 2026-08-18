import { describe, expect, it } from 'vitest';
import { parseByteRange } from '../utils/range';

describe('HTTP Byte Range Parser Unit Tests', () => {
  const FILE_SIZE = 1000000; // 1 MB (1,000,000 bytes)

  it('should parse valid start-end range (bytes=0-499)', () => {
    const result = parseByteRange('bytes=0-499', FILE_SIZE);
    expect(result.type).toBe('success');
    if (result.type === 'success') {
      expect(result.range.start).toBe(0);
      expect(result.range.end).toBe(499);
      expect(result.range.chunkSize).toBe(500);
      expect(result.range.totalSize).toBe(FILE_SIZE);
      expect(result.range.contentRange).toBe('bytes 0-499/1000000');
    }
  });

  it('should parse open-ended range (bytes=1000-)', () => {
    const result = parseByteRange('bytes=1000-', FILE_SIZE);
    expect(result.type).toBe('success');
    if (result.type === 'success') {
      expect(result.range.start).toBe(1000);
      expect(result.range.end).toBe(999999);
      expect(result.range.chunkSize).toBe(999000);
      expect(result.range.contentRange).toBe('bytes 1000-999999/1000000');
    }
  });

  it('should parse suffix range (bytes=-500)', () => {
    const result = parseByteRange('bytes=-500', FILE_SIZE);
    expect(result.type).toBe('success');
    if (result.type === 'success') {
      expect(result.range.start).toBe(999500);
      expect(result.range.end).toBe(999999);
      expect(result.range.chunkSize).toBe(500);
      expect(result.range.contentRange).toBe('bytes 999500-999999/1000000');
    }
  });

  it('should reject invalid range syntax', () => {
    const result1 = parseByteRange('invalid-header', FILE_SIZE);
    expect(result1.type).toBe('invalid');

    const result2 = parseByteRange('bytes=abc-def', FILE_SIZE);
    expect(result2.type).toBe('invalid');
  });

  it('should reject multiple ranges', () => {
    const result = parseByteRange('bytes=0-100,200-300', FILE_SIZE);
    expect(result.type).toBe('multiple_unsupported');
  });

  it('should handle unsatisfiable range out of bounds', () => {
    const result = parseByteRange('bytes=2000000-3000000', FILE_SIZE);
    expect(result.type).toBe('unsatisfiable');
    if (result.type === 'unsatisfiable') {
      expect(result.totalSize).toBe(FILE_SIZE);
    }
  });
});
