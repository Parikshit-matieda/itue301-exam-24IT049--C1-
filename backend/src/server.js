import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { registerAppointmentListeners } from './events/appointmentEvents.js';

async function start() {
  try {
    await connectDatabase();
    // eslint-disable-next-line no-console
    console.log(`[db] connected to ${env.mongoUri}`);

    // Task 5: attach the appointment event listeners before serving traffic.
    registerAppointmentListeners();

    const app = createApp();
    const server = app.listen(env.port, () => {
      // eslint-disable-next-line no-console
      console.log(`[api] MediSlot listening on http://localhost:${env.port}/api/v1`);
    });

    const shutdown = async (signal) => {
      // eslint-disable-next-line no-console
      console.log(`[api] ${signal} received, shutting down.`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[api] failed to start:', error.message);
    process.exit(1);
  }
}

start();
