/** Small error with a status code that the global handler understands. */
export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export default httpError;
