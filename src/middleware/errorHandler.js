// An error we throw on purpose, with the HTTP status the client should see.
class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

function notFound(req, _res, next) {
  // req.path, not req.originalUrl: the query string could hold patient details.
  next(new AppError(404, `Route not found: ${req.method} ${req.path}`));
}

// Express knows this is the error handler because it takes 4 arguments.
// Express 5 also sends errors thrown in async handlers here automatically.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  // Body was not valid JSON (thrown by express.json()).
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body is not valid JSON' } });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: { message: 'Request body is too large' } });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { message: err.message, ...(err.details && { details: err.details }) },
    });
  }

  // Mongoose schema checks are a second line of defence behind our validators.
  // Report which fields failed, never the values, since they may be patient data.
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: { message: 'Validation failed', details: Object.keys(err.errors) },
    });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: { message: `Invalid value for ${err.path}` } });
  }

  // Driver errors and stacks may embed record values, even during development.
  // req.path holds at most a record id; the query string is never logged.
  console.error('Unexpected request error', { method: req.method, path: req.path, status: 500 });
  return res.status(500).json({ error: { message: 'Internal server error' } });
}

module.exports = { AppError, notFound, errorHandler };
