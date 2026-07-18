import { createHash, randomBytes } from 'node:crypto';

const REFRESH_TOKEN_BYTES = 32;

/** Opaque, high-entropy token — not a JWT, so it's directly revocable by DB lookup. */
export const generateRefreshTokenValue = (): string =>
  randomBytes(REFRESH_TOKEN_BYTES).toString('hex');

/** Only the hash is ever persisted, so a DB read alone can't be replayed as a live session. */
export const hashRefreshToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
