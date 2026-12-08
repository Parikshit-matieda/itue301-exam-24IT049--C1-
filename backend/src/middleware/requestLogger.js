/**
 * Global request logger — runs for every request, including 401/403/404,
 * and reports the final status from the `finish` event.
 */
export function requestLogger(req, res, next) {
  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const line = [
      new Date().toISOString(),
      req.method,
      req.originalUrl,
      res.statusCode,
      `${durationMs.toFixed(1)}ms`,
    ].join(' ');
    // eslint-disable-next-line no-console
    console.log(line);
  });

  next();
}

export default requestLogger;
