import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MediaRootNotFoundError, MediaScannerService } from '../services/scanner';
import { generateMediaId } from '../utils/id';
import { isPathWithinBoundary } from '../utils/security';

describe('MediaScannerService Unit Tests', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dstream-scan-test-'));
  });

  afterEach(async () => {
    if (tempDir && fs.existsSync(tempDir)) {
      await fs.promises.rm(tempDir, { recursive: true, force: true });
    }
  });

  it('1. should return empty array and count 0 for an empty media directory', async () => {
    const scanner = new MediaScannerService(tempDir);
    const result = await scanner.scan();
    expect(result.items).toEqual([]);
    expect(result.count).toBe(0);
  });

  it('2. should discover a single supported video file', async () => {
    const filePath = path.join(tempDir, 'movie.mp4');
    await fs.promises.writeFile(filePath, 'fake video content');

    const scanner = new MediaScannerService(tempDir);
    const result = await scanner.scan();

    expect(result.count).toBe(1);
    expect(result.items[0]?.name).toBe('movie.mp4');
    expect(result.items[0]?.extension).toBe('.mp4');
    expect(result.items[0]?.relativePath).toBe('movie.mp4');
    expect(result.items[0]?.type).toBe('video');
  });

  it('3. should discover multiple supported video files', async () => {
    await fs.promises.writeFile(path.join(tempDir, 'movie1.mp4'), 'content1');
    await fs.promises.writeFile(path.join(tempDir, 'movie2.mkv'), 'content2');
    await fs.promises.writeFile(path.join(tempDir, 'movie3.webm'), 'content3');

    const scanner = new MediaScannerService(tempDir);
    const result = await scanner.scan();

    expect(result.count).toBe(3);
    const names = result.items.map((i) => i.name);
    expect(names).toContain('movie1.mp4');
    expect(names).toContain('movie2.mkv');
    expect(names).toContain('movie3.webm');
  });

  it('4. should recursively discover video files in subdirectories', async () => {
    const moviesDir = path.join(tempDir, 'Movies');
    const showsDir = path.join(tempDir, 'Shows', 'Breaking Bad');
    await fs.promises.mkdir(moviesDir, { recursive: true });
    await fs.promises.mkdir(showsDir, { recursive: true });

    await fs.promises.writeFile(path.join(moviesDir, 'Interstellar.mp4'), 'content');
    await fs.promises.writeFile(path.join(showsDir, 'S01E01.mkv'), 'content');

    const scanner = new MediaScannerService(tempDir);
    const result = await scanner.scan();

    expect(result.count).toBe(2);
    const paths = result.items.map((i) => i.relativePath);
    expect(paths).toContain('Movies/Interstellar.mp4');
    expect(paths).toContain('Shows/Breaking Bad/S01E01.mkv');
  });

  it('5. should handle case-insensitive extensions (.mp4, .MP4, .mkv, .MKV)', async () => {
    await fs.promises.writeFile(path.join(tempDir, 'video1.MP4'), 'content');
    await fs.promises.writeFile(path.join(tempDir, 'video2.MKV'), 'content');
    await fs.promises.writeFile(path.join(tempDir, 'video3.WebM'), 'content');
    await fs.promises.writeFile(path.join(tempDir, 'video4.TS'), 'content');

    const scanner = new MediaScannerService(tempDir);
    const result = await scanner.scan();

    expect(result.count).toBe(4);
    expect(result.items.map((i) => i.extension)).toEqual(['.mp4', '.mkv', '.webm', '.ts']);
  });

  it('6. should ignore unsupported file extensions (.zip, .rar, .jpg, .png, .txt, .exe, .pdf)', async () => {
    await fs.promises.writeFile(path.join(tempDir, 'archive.zip'), 'content');
    await fs.promises.writeFile(path.join(tempDir, 'archive.rar'), 'content');
    await fs.promises.writeFile(path.join(tempDir, 'poster.jpg'), 'content');
    await fs.promises.writeFile(path.join(tempDir, 'thumb.png'), 'content');
    await fs.promises.writeFile(path.join(tempDir, 'notes.txt'), 'content');
    await fs.promises.writeFile(path.join(tempDir, 'installer.exe'), 'content');
    await fs.promises.writeFile(path.join(tempDir, 'doc.pdf'), 'content');
    await fs.promises.writeFile(path.join(tempDir, 'valid.mp4'), 'content');

    const scanner = new MediaScannerService(tempDir);
    const result = await scanner.scan();

    expect(result.count).toBe(1);
    expect(result.items[0]?.name).toBe('valid.mp4');
  });

  it('7. should generate stable, deterministic IDs for media files', () => {
    const id1 = generateMediaId('Movies/Interstellar.mp4');
    const id2 = generateMediaId('Movies/Interstellar.mp4');
    const idWindows = generateMediaId('Movies\\Interstellar.mp4');

    expect(id1).toBe(id2);
    expect(id1).toBe(idWindows);
    expect(id1).toMatch(/^[a-f0-9]{32}$/);
  });

  it('8. should produce different IDs for different file paths', () => {
    const id1 = generateMediaId('Movies/Movie1.mp4');
    const id2 = generateMediaId('Movies/Movie2.mp4');

    expect(id1).not.toBe(id2);
  });

  it('9. should generate clean relative paths using forward slashes', async () => {
    const subDir = path.join(tempDir, 'Folder', 'SubFolder');
    await fs.promises.mkdir(subDir, { recursive: true });
    await fs.promises.writeFile(path.join(subDir, 'video.avi'), 'content');

    const scanner = new MediaScannerService(tempDir);
    const result = await scanner.scan();

    expect(result.items[0]?.relativePath).toBe('Folder/SubFolder/video.avi');
  });

  it('10. should NOT expose absolute filesystem paths in the returned MediaItem objects', async () => {
    await fs.promises.writeFile(path.join(tempDir, 'secret.mp4'), 'content');

    const scanner = new MediaScannerService(tempDir);
    const result = await scanner.scan();

    const item = result.items[0]!;
    expect((item as unknown as Record<string, unknown>).absolutePath).toBeUndefined();
    expect(JSON.stringify(item)).not.toContain(tempDir);
    expect(JSON.stringify(item)).not.toContain('D:\\');
    expect(JSON.stringify(item)).not.toContain('/tmp');
  });

  it('11. should prevent path traversal outside MEDIA_ROOT', () => {
    expect(isPathWithinBoundary(path.join(tempDir, 'sub', 'file.mp4'), tempDir)).toBe(true);
    expect(isPathWithinBoundary(path.join(tempDir, '..', 'outside.mp4'), tempDir)).toBe(false);
    expect(isPathWithinBoundary('C:\\Windows\\System32', tempDir)).toBe(false);
  });

  it('12. should throw MediaRootNotFoundError when media root does not exist', async () => {
    const nonExistentDir = path.join(tempDir, 'does-not-exist-dir');
    const scanner = new MediaScannerService(nonExistentDir);

    await expect(scanner.scan()).rejects.toThrow(MediaRootNotFoundError);
  });

  it('13. should report correct file size in bytes', async () => {
    const filePath = path.join(tempDir, 'sized.mp4');
    const content = Buffer.alloc(1024 * 50); // 50 KB
    await fs.promises.writeFile(filePath, content);

    const scanner = new MediaScannerService(tempDir);
    const result = await scanner.scan();

    expect(result.items[0]?.size).toBe(50 * 1024);
  });

  it('14. should report valid modification timestamp (modifiedAt) in ISO format', async () => {
    const filePath = path.join(tempDir, 'time.mp4');
    await fs.promises.writeFile(filePath, 'content');

    const scanner = new MediaScannerService(tempDir);
    const result = await scanner.scan();

    const modifiedAt = result.items[0]?.modifiedAt;
    expect(modifiedAt).toBeDefined();
    expect(new Date(modifiedAt!).getTime()).not.toBeNaN();
  });
});
