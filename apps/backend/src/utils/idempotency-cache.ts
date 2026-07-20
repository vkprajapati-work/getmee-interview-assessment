interface CacheEntry<T> {
  response: T;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 5 * 60 * 1000;

/**
 * Short-TTL `{ userId, key } → response` cache backing the optional `Idempotency-Key` header
 * on non-upsert creation endpoints (`POST /resumes`, `POST /interviews`) — see
 * docs/PROJECT_CONTEXT.md §8b. A repeat call with the same key replays the cached response
 * instead of creating a second resource.
 */
export class IdempotencyCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();

  public constructor(private readonly ttlMs: number = DEFAULT_TTL_MS) {}

  public get(userId: string, key: string): T | undefined {
    const cacheKey = IdempotencyCache.buildKey(userId, key);
    const entry = this.store.get(cacheKey);
    if (!entry) {
      return undefined;
    }
    if (entry.expiresAt < Date.now()) {
      this.store.delete(cacheKey);
      return undefined;
    }
    return entry.response;
  }

  public set(userId: string, key: string, response: T): void {
    this.store.set(IdempotencyCache.buildKey(userId, key), {
      response,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  private static buildKey(userId: string, key: string): string {
    return `${userId}:${key}`;
  }
}
