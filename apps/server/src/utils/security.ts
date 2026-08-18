import fs from 'node:fs';
import path from 'node:path';

/**
 * Validates that a target filesystem path is strictly located within the specified root boundary directory.
 * Prevents directory traversal attacks (e.g. `../../etc/passwd` or `..\..\file`).
 */
export function isPathWithinBoundary(targetPath: string, rootPath: string): boolean {
  const resolvedRoot = path.resolve(rootPath);
  const resolvedTarget = path.resolve(targetPath);

  // Check if target is equal to root or inside root directory
  if (resolvedTarget === resolvedRoot) {
    return true;
  }

  const relative = path.relative(resolvedRoot, resolvedTarget);
  const isOutside = relative.startsWith('..') || path.isAbsolute(relative);

  return !isOutside;
}

/**
 * Checks if a target file or directory (including symlinks/junctions) safely resolves within rootPath.
 */
export async function isSymlinkSafe(targetPath: string, rootPath: string): Promise<boolean> {
  try {
    const lstat = await fs.promises.lstat(targetPath);
    if (lstat.isSymbolicLink()) {
      const realPath = await fs.promises.realpath(targetPath);
      return isPathWithinBoundary(realPath, rootPath);
    }
    return true;
  } catch {
    return false;
  }
}
