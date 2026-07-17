import type { Server } from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectToDatabase, disconnectFromDatabase } from './database/mongoose.js';

const app = createApp();

let server: Server | undefined;

const start = (): void => {
  server = app.listen(env.PORT, () => {
    logger.info(`server listening on port ${env.PORT}`);
  });

  connectToDatabase().catch((error: unknown) => {
    logger.error(
      'failed to connect to MongoDB — API endpoints that need the database will fail until it recovers',
      {
        message: error instanceof Error ? error.message : String(error),
      },
    );
  });
};

const shutdown = (signal: string): void => {
  logger.info(`received ${signal}, shutting down gracefully`);
  server?.close(() => {
    disconnectFromDatabase()
      .catch(() => undefined)
      .finally(() => process.exit(0));
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start();
