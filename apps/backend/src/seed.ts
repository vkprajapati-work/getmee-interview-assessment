import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectToDatabase, disconnectFromDatabase } from './database/mongoose.js';
import { hashPassword } from './modules/users/password.js';
import { UsersRepository } from './modules/users/users.repository.js';

const seedAdmin = async (): Promise<void> => {
  const repo = new UsersRepository();
  const existing = await repo.findByEmail(env.SEED_ADMIN_EMAIL);

  if (existing) {
    logger.info('seed: admin account already exists, skipping', { email: env.SEED_ADMIN_EMAIL });
    return;
  }

  const passwordHash = await hashPassword(env.SEED_ADMIN_PASSWORD);
  await repo.create({
    name: env.SEED_ADMIN_NAME,
    email: env.SEED_ADMIN_EMAIL,
    passwordHash,
    role: 'admin',
  });
  logger.info('seed: created demo admin account', {
    email: env.SEED_ADMIN_EMAIL,
    password: env.SEED_ADMIN_PASSWORD,
  });
};

const run = async (): Promise<void> => {
  await connectToDatabase();
  try {
    await seedAdmin();
  } finally {
    await disconnectFromDatabase();
  }
};

run().catch((error: unknown) => {
  logger.error('seed: failed', { message: error instanceof Error ? error.message : String(error) });
  process.exitCode = 1;
});
