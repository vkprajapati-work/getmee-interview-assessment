import { Types } from 'mongoose';
import { AppError } from '../../errors/app-error.js';
import { hashPassword } from './password.js';
import { hashRefreshToken } from './refresh-token.js';
import type { RefreshTokenRecord } from './refresh-token.repository.js';
import { RefreshTokenRepository } from './refresh-token.repository.js';
import type { UserRecord, UserRecordWithPassword } from './users.repository.js';
import { UsersRepository } from './users.repository.js';
import type { UserRole } from './users.types.js';
import { UsersService } from './users.service.js';

type FakeStoredUser = UserRecordWithPassword;

const buildFakeRepo = (seed: FakeStoredUser[] = []) => {
  const store = [...seed];

  const toRecord = (user: FakeStoredUser): UserRecord => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  });

  const fakeRepo = {
    findByEmail: (email: string) => {
      const found = store.find((user) => user.email === email);
      return Promise.resolve(found ? toRecord(found) : null);
    },
    findByEmailWithPassword: (email: string) => {
      const found = store.find((user) => user.email === email);
      return Promise.resolve(found ?? null);
    },
    findById: (id: string) => {
      const found = store.find((user) => user._id.toString() === id);
      return Promise.resolve(found ? toRecord(found) : null);
    },
    create: (data: { name: string; email: string; passwordHash: string; role: UserRole }) => {
      const created: FakeStoredUser = {
        _id: new Types.ObjectId(),
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.push(created);
      return Promise.resolve(toRecord(created));
    },
    list: ({ page, limit, role }: { page: number; limit: number; role?: UserRole }) => {
      const filtered = role ? store.filter((user) => user.role === role) : store;
      const items = filtered.slice((page - 1) * limit, page * limit).map(toRecord);
      return Promise.resolve({ items, total: filtered.length });
    },
    updateById: (id: string, updates: Partial<Pick<UserRecord, 'role' | 'isActive'>>) => {
      const found = store.find((user) => user._id.toString() === id);
      if (!found) return Promise.resolve(null);
      Object.assign(found, updates);
      return Promise.resolve(toRecord(found));
    },
  } satisfies Partial<UsersRepository>;

  return { fakeRepo: fakeRepo as unknown as UsersRepository, store };
};

const buildFakeRefreshTokenRepo = () => {
  const store = new Map<string, RefreshTokenRecord>();

  const fakeRefreshTokenRepo = {
    create: (data: { userId: string; tokenHash: string; expiresAt: Date }) => {
      store.set(data.tokenHash, {
        userId: new Types.ObjectId(data.userId),
        tokenHash: data.tokenHash,
        expiresAt: data.expiresAt,
      });
      return Promise.resolve();
    },
    findByHash: (tokenHash: string) => Promise.resolve(store.get(tokenHash) ?? null),
    deleteByHash: (tokenHash: string) => {
      store.delete(tokenHash);
      return Promise.resolve();
    },
    deleteAllForUser: (userId: string) => {
      for (const [hash, record] of store) {
        if (record.userId.toString() === userId) store.delete(hash);
      }
      return Promise.resolve();
    },
  } satisfies Partial<RefreshTokenRepository>;

  return { fakeRefreshTokenRepo: fakeRefreshTokenRepo as unknown as RefreshTokenRepository, store };
};

describe('UsersService', () => {
  describe('register', () => {
    it('creates a candidate account and issues an access+refresh token pair', async () => {
      const { fakeRepo } = buildFakeRepo();
      const { fakeRefreshTokenRepo } = buildFakeRefreshTokenRepo();
      const service = new UsersService(fakeRepo, fakeRefreshTokenRepo);

      const { user, accessToken, refreshToken } = await service.register({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'password123',
      });

      expect(user.role).toBe('candidate');
      expect(user.email).toBe('ada@example.com');
      expect(accessToken.length).toBeGreaterThan(0);
      expect(refreshToken.length).toBeGreaterThan(0);
    });

    it('rejects a duplicate email with a conflict error', async () => {
      const existingHash = await hashPassword('password123');
      const { fakeRepo } = buildFakeRepo([
        {
          _id: new Types.ObjectId(),
          name: 'Existing',
          email: 'ada@example.com',
          passwordHash: existingHash,
          role: 'candidate',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);
      const { fakeRefreshTokenRepo } = buildFakeRefreshTokenRepo();
      const service = new UsersService(fakeRepo, fakeRefreshTokenRepo);

      await expect(
        service.register({ name: 'Ada', email: 'ada@example.com', password: 'password123' }),
      ).rejects.toMatchObject({ statusCode: 409, code: 'CONFLICT' } as Partial<AppError>);
    });
  });

  describe('login', () => {
    const setupWithUser = async (overrides: Partial<FakeStoredUser> = {}) => {
      const passwordHash = await hashPassword('correct-password');
      const { fakeRepo } = buildFakeRepo([
        {
          _id: new Types.ObjectId(),
          name: 'Grace Hopper',
          email: 'grace@example.com',
          passwordHash,
          role: 'candidate',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...overrides,
        },
      ]);
      const { fakeRefreshTokenRepo, store } = buildFakeRefreshTokenRepo();
      return {
        service: new UsersService(fakeRepo, fakeRefreshTokenRepo),
        refreshTokenStore: store,
      };
    };

    it('logs in with correct credentials', async () => {
      const { service } = await setupWithUser();

      const { user, accessToken, refreshToken } = await service.login({
        email: 'grace@example.com',
        password: 'correct-password',
      });

      expect(user.email).toBe('grace@example.com');
      expect(accessToken.length).toBeGreaterThan(0);
      expect(refreshToken.length).toBeGreaterThan(0);
    });

    it('rejects an unknown email', async () => {
      const { service } = await setupWithUser();

      await expect(
        service.login({ email: 'nobody@example.com', password: 'whatever' }),
      ).rejects.toMatchObject({ statusCode: 401, code: 'UNAUTHORIZED' } as Partial<AppError>);
    });

    it('rejects the wrong password', async () => {
      const { service } = await setupWithUser();

      await expect(
        service.login({ email: 'grace@example.com', password: 'wrong-password' }),
      ).rejects.toMatchObject({ statusCode: 401, code: 'UNAUTHORIZED' } as Partial<AppError>);
    });

    it('rejects a deactivated account even with correct credentials', async () => {
      const { service } = await setupWithUser({ isActive: false });

      await expect(
        service.login({ email: 'grace@example.com', password: 'correct-password' }),
      ).rejects.toMatchObject({ statusCode: 403, code: 'FORBIDDEN' } as Partial<AppError>);
    });
  });

  describe('refreshSession', () => {
    const setupLoggedIn = async () => {
      const passwordHash = await hashPassword('correct-password');
      const { fakeRepo, store } = buildFakeRepo([
        {
          _id: new Types.ObjectId(),
          name: 'Grace Hopper',
          email: 'grace@example.com',
          passwordHash,
          role: 'candidate',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);
      const { fakeRefreshTokenRepo } = buildFakeRefreshTokenRepo();
      const service = new UsersService(fakeRepo, fakeRefreshTokenRepo);
      const { refreshToken } = await service.login({
        email: 'grace@example.com',
        password: 'correct-password',
      });
      return { service, refreshToken, userStore: store };
    };

    it('exchanges a valid refresh token for a new pair', async () => {
      const { service, refreshToken } = await setupLoggedIn();

      const result = await service.refreshSession(refreshToken);

      expect(result.user.email).toBe('grace@example.com');
      expect(result.accessToken.length).toBeGreaterThan(0);
      expect(result.refreshToken).not.toBe(refreshToken);
    });

    it('rotates the token — the same refresh token cannot be used twice', async () => {
      const { service, refreshToken } = await setupLoggedIn();

      await service.refreshSession(refreshToken);

      await expect(service.refreshSession(refreshToken)).rejects.toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
      } as Partial<AppError>);
    });

    it('rejects an unknown refresh token', async () => {
      const { service } = await setupLoggedIn();

      await expect(service.refreshSession('not-a-real-token')).rejects.toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
      } as Partial<AppError>);
    });

    it('rejects an expired refresh token', async () => {
      const { fakeRepo } = buildFakeRepo();
      const { fakeRefreshTokenRepo } = buildFakeRefreshTokenRepo();
      const service = new UsersService(fakeRepo, fakeRefreshTokenRepo);
      const created = await fakeRepo.create({
        name: 'Test',
        email: 'expired@example.com',
        passwordHash: 'irrelevant',
        role: 'candidate',
      });
      await fakeRefreshTokenRepo.create({
        userId: created._id.toString(),
        tokenHash: hashRefreshToken('expired-token'),
        expiresAt: new Date(Date.now() - 1000),
      });

      await expect(service.refreshSession('expired-token')).rejects.toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
      } as Partial<AppError>);
    });

    it('rejects a valid refresh token for a since-deactivated user', async () => {
      const { service, refreshToken, userStore } = await setupLoggedIn();
      userStore[0]!.isActive = false;

      await expect(service.refreshSession(refreshToken)).rejects.toMatchObject({
        statusCode: 403,
        code: 'FORBIDDEN',
      } as Partial<AppError>);
    });
  });

  describe('logout', () => {
    it('revokes the refresh token so it can no longer be exchanged', async () => {
      const passwordHash = await hashPassword('correct-password');
      const { fakeRepo } = buildFakeRepo([
        {
          _id: new Types.ObjectId(),
          name: 'Grace Hopper',
          email: 'grace@example.com',
          passwordHash,
          role: 'candidate',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);
      const { fakeRefreshTokenRepo } = buildFakeRefreshTokenRepo();
      const service = new UsersService(fakeRepo, fakeRefreshTokenRepo);
      const { refreshToken } = await service.login({
        email: 'grace@example.com',
        password: 'correct-password',
      });

      await service.logout(refreshToken);

      await expect(service.refreshSession(refreshToken)).rejects.toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
      } as Partial<AppError>);
    });

    it('does nothing when no refresh token is provided', async () => {
      const { fakeRepo } = buildFakeRepo();
      const { fakeRefreshTokenRepo } = buildFakeRefreshTokenRepo();
      const service = new UsersService(fakeRepo, fakeRefreshTokenRepo);

      await expect(service.logout(undefined)).resolves.toBeUndefined();
    });
  });

  describe('getById', () => {
    it('throws NotFoundError for an unknown id', async () => {
      const { fakeRepo } = buildFakeRepo();
      const { fakeRefreshTokenRepo } = buildFakeRefreshTokenRepo();
      const service = new UsersService(fakeRepo, fakeRefreshTokenRepo);

      await expect(service.getById(new Types.ObjectId().toString())).rejects.toMatchObject({
        statusCode: 404,
        code: 'NOT_FOUND',
      } as Partial<AppError>);
    });
  });

  describe('createUser (admin action)', () => {
    it('creates an interviewer account', async () => {
      const { fakeRepo } = buildFakeRepo();
      const { fakeRefreshTokenRepo } = buildFakeRefreshTokenRepo();
      const service = new UsersService(fakeRepo, fakeRefreshTokenRepo);

      const user = await service.createUser({
        name: 'Ivy Interviewer',
        email: 'ivy@example.com',
        password: 'password123',
        role: 'interviewer',
      });

      expect(user.role).toBe('interviewer');
    });
  });

  describe('listUsers', () => {
    it('filters by role', async () => {
      const passwordHash = await hashPassword('password123');
      const { fakeRepo } = buildFakeRepo([
        {
          _id: new Types.ObjectId(),
          name: 'Candidate One',
          email: 'c1@example.com',
          passwordHash,
          role: 'candidate',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          _id: new Types.ObjectId(),
          name: 'Interviewer One',
          email: 'i1@example.com',
          passwordHash,
          role: 'interviewer',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);
      const { fakeRefreshTokenRepo } = buildFakeRefreshTokenRepo();
      const service = new UsersService(fakeRepo, fakeRefreshTokenRepo);

      const result = await service.listUsers({ page: 1, limit: 10, role: 'interviewer' });

      expect(result.total).toBe(1);
      expect(result.items[0]?.email).toBe('i1@example.com');
    });
  });

  describe('updateUser', () => {
    it('throws NotFoundError when the user does not exist', async () => {
      const { fakeRepo } = buildFakeRepo();
      const { fakeRefreshTokenRepo } = buildFakeRefreshTokenRepo();
      const service = new UsersService(fakeRepo, fakeRefreshTokenRepo);

      await expect(
        service.updateUser(new Types.ObjectId().toString(), { isActive: false }),
      ).rejects.toMatchObject({ statusCode: 404, code: 'NOT_FOUND' } as Partial<AppError>);
    });
  });
});
