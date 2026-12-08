/** Unknown route -> 404 in the same envelope as every other error. */
export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

export default notFound;
