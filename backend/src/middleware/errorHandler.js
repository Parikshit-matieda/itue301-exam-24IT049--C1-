/**
 * Single exit point for every failure: { success: false, message } with a real
 * status code, and no stack trace in the response body.
 */
export function errorHandler(err, req, res, _next) {
  let status = err.status ?? err.statusCode ?? 500;
  let message = err.message || 'Something went wrong on the server.';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(' ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = `${err.path} is not a valid value.`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue ?? { field: '' })[0];
    message = `That ${field || 'value'} is already taken.`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Your session is not valid. Please sign in again.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body must be valid JSON.';
  }

  if (status >= 500) {
    // eslint-disable-next-line no-console
    console.error('[error]', err);
    message = 'Internal server error.';
  }

  res.status(status).json({ success: false, message });
}

export default errorHandler;
