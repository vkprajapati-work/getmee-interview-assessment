import mongoose from 'mongoose';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

const CONNECTION_TIMEOUT_MS = 10_000;

/** Never log a connection string's credentials, even to a local diagnostic tool. */
const redactUri = (uri: string): string => uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:****@');

/**
 * The MongoDB driver's own error messages are often already specific (e.g. Atlas's IP-allowlist
 * message tells you exactly what to do) — this just adds a one-line diagnosis + fix for the
 * handful of failure modes that come up in practice, so `pnpm --filter backend db:check` is
 * useful without having to go read driver internals.
 */
const diagnose = (error: unknown): string => {
  const message = error instanceof Error ? error.message : String(error);

  if (/whitelist|ip that isn't allowed|ip address/i.test(message)) {
    return `${message}\n→ Likely cause: your current IP isn't on the MongoDB Atlas cluster's Network Access allowlist. Fix: Atlas dashboard → Network Access → Add IP Address (your current IP, or "Allow Access from Anywhere" for local dev).`;
  }
  if (/bad auth|authentication failed/i.test(message)) {
    return `${message}\n→ Likely cause: the username/password in MONGODB_URI is wrong, or that database user doesn't have access to this cluster/database. Fix: check the credentials in apps/backend/.env against your Atlas database user.`;
  }
  if (/querySrv|ENOTFOUND|getaddrinfo/i.test(message)) {
    return `${message}\n→ Likely cause: the hostname in MONGODB_URI can't be resolved — a typo, or a DNS/network issue (no internet access, a VPN blocking SRV lookups). Fix: verify the connection string in apps/backend/.env.`;
  }
  return message;
};

const checkDatabaseConnection = async (): Promise<void> => {
  logger.info('checking MongoDB connection...', { uri: redactUri(env.MONGODB_URI) });

  try {
    await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: CONNECTION_TIMEOUT_MS });
    logger.info('MongoDB connection succeeded');
    await mongoose.disconnect();
  } catch (error) {
    logger.error('MongoDB connection failed', { reason: diagnose(error) });
    process.exitCode = 1;
  }
};

checkDatabaseConnection().catch((error: unknown) => {
  logger.error('db:check crashed unexpectedly', {
    message: error instanceof Error ? error.message : String(error),
  });
  process.exitCode = 1;
});
