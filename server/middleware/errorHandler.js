function sendError(res, statusCode, message) {
  return res.status(statusCode).json({ error: message });
}

// Central error-handling middleware.
// Must be registered as the last middleware.
function errorHandler(err, req, res, next) {
  // Malformed JSON request body -> 400
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, 400, 'Invalid JSON body');
  }
  // Mongoose ValidationError or CastError -> 400
  if (err && (err.name === 'ValidationError' || err.name === 'CastError')) {
    return sendError(res, 400, err.message);
  }
  // Anything else -> 500
  console.error(err);
  return sendError(res, 500, 'Internal server error');
}

module.exports = errorHandler;
