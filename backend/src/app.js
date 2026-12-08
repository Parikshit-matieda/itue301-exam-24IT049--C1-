import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { requestLogger } from './middleware/requestLogger.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin(origin, callback) {
        // No Origin header: curl, Postman, server-to-server.
        if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
        return callback(new Error(`Origin ${origin} is not allowed by CORS.`));
      },
    })
  );

  app.use(express.json({ limit: '100kb' }));

  // Global logger: every request, including rejected ones.
  app.use(requestLogger);

  app.use('/api/v1', routes);

  // Order matters: 404 first, then the single error exit.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp;
