export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Uploaded image exceeds the 5 MB file size limit.' });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request payload.' });
  }
  if (err?.message?.includes('Unsupported file type')) {
    return res.status(400).json({ error: err.message });
  }
  if (err?.message === 'CORS origin not allowed') {
    return res.status(403).json({ error: 'Cross-origin request blocked by CORS policy.' });
  }

  console.error('[API Error]', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    error: status >= 500 ? 'Internal server error. Please try again.' : err.message,
  });
}
