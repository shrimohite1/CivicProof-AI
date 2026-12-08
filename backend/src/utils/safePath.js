import fs from 'fs';
import path from 'path';

/**
 * Returns true only if `targetPath` is strictly nested inside `baseDir`.
 */
export function isWithinDirectory(baseDir, targetPath) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  const rel = path.relative(resolvedBase, resolvedTarget);
  return Boolean(rel) && !rel.startsWith('..') && !path.isAbsolute(rel);
}

/**
 * Validates a single path segment (e.g., folder or owner ID) against strict allowlist characters.
 */
export function assertSafePathSegment(segment, label = 'path segment') {
  if (typeof segment !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(segment)) {
    throw new Error(`Invalid ${label}: contains disallowed characters.`);
  }
  return segment;
}

/**
 * Validates and resolves an untrusted path or filename against a fixed, trusted base directory.
 * Rejects null bytes, traversal sequences, symlinks, and paths escaping `baseDir`.
 */
export function resolveSafePath(
  baseDir,
  untrustedPath,
  {
    allowedExtensions = null,
    allowAbsoluteWithinBase = false,
    flatFilenameOnly = false,
    mustExist = false,
  } = {}
) {
  if (typeof untrustedPath !== 'string' || untrustedPath.trim().length === 0) {
    throw new Error('File path must be a non-empty string.');
  }
  if (untrustedPath.includes('\0')) {
    throw new Error('File path contains null bytes.');
  }

  const trimmed = untrustedPath.trim();

  if (flatFilenameOnly) {
    if (
      /[\\/]/.test(trimmed) ||
      trimmed.includes('..') ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(trimmed)
    ) {
      throw new Error('Invalid filename.');
    }
  }

  if (!allowAbsoluteWithinBase && path.isAbsolute(trimmed)) {
    throw new Error('Absolute file paths are not permitted.');
  }

  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, trimmed);

  if (!isWithinDirectory(resolvedBase, resolvedTarget)) {
    throw new Error('Access denied: path escapes the permitted base directory.');
  }

  if (Array.isArray(allowedExtensions) && allowedExtensions.length > 0) {
    const ext = path.extname(resolvedTarget).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      throw new Error(`Disallowed file extension "${ext || '(none)'}".`);
    }
  }

  const realBase = fs.existsSync(resolvedBase) ? fs.realpathSync(resolvedBase) : resolvedBase;

  if (fs.existsSync(resolvedTarget)) {
    const lstat = fs.lstatSync(resolvedTarget);
    if (lstat.isSymbolicLink()) {
      throw new Error('Symbolic links are not permitted for file access.');
    }
    const realTarget = fs.realpathSync(resolvedTarget);
    if (!isWithinDirectory(realBase, realTarget)) {
      throw new Error('Access denied: resolved path escapes the permitted base directory.');
    }
    if (mustExist && !lstat.isFile()) {
      throw new Error('Target path must be a regular file.');
    }
  } else {
    if (mustExist) {
      throw new Error('Target file does not exist.');
    }
    const parentDir = path.dirname(resolvedTarget);
    if (fs.existsSync(parentDir)) {
      const realParent = fs.realpathSync(parentDir);
      if (realParent !== realBase && !isWithinDirectory(realBase, realParent)) {
        throw new Error('Access denied: parent directory escapes the permitted base directory.');
      }
    }
  }

  return resolvedTarget;
}
