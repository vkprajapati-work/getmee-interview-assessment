import { env } from '../../config/env.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../shared/errors.js';
import { signAccessToken } from './jwt.js';
import { comparePassword, hashPassword } from './password.js';
import { RefreshTokenRepository } from './refresh-token.repository.js';
import { generateRefreshTokenValue, hashRefreshToken } from './refresh-token.js';
import { UsersRepository, type UserRecord } from './users.repository.js';
import type { PublicUser, UserRole } from './users.types.js';
import type {
  CreateUserInput,
  LoginInput,
  RegisterInput,
  UpdateUserInput,
} from './users.validation.js';

const toPublicUser = (record: UserRecord): PublicUser => ({
  id: record._id.toString(),
  name: record.name,
  email: record.email,
  role: record.role,
  isActive: record.isActive,
  createdAt: record.createdAt,
});

export interface AuthResult {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}

export interface ListUsersParams {
  page: number;
  limit: number;
  role?: UserRole;
}

export interface ListUsersResult {
  items: PublicUser[];
  total: number;
}

export class UsersService {
  public constructor(
    private readonly repo = new UsersRepository(),
    private readonly refreshTokenRepo = new RefreshTokenRepository(),
  ) {}

  public async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await this.repo.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const created = await this.repo.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'candidate',
    });

    return this.issueAuthResult(created);
  }

  public async login(input: LoginInput): Promise<AuthResult> {
    const record = await this.repo.findByEmailWithPassword(input.email);
    if (!record) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordMatches = await comparePassword(input.password, record.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!record.isActive) {
      throw new ForbiddenError('This account has been deactivated');
    }

    return this.issueAuthResult(record);
  }

  /**
   * Exchanges a valid refresh token for a new access+refresh token pair, rotating
   * (invalidating) the used one — a refresh token can only ever be used once.
   */
  public async refreshSession(rawRefreshToken: string): Promise<AuthResult> {
    const tokenHash = hashRefreshToken(rawRefreshToken);
    const record = await this.refreshTokenRepo.findByHash(tokenHash);

    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    // Rotate immediately: this hash is now spent, valid or not, before anything else can fail.
    await this.refreshTokenRepo.deleteByHash(tokenHash);

    const user = await this.repo.findById(record.userId.toString());
    if (!user) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }
    if (!user.isActive) {
      throw new ForbiddenError('This account has been deactivated');
    }

    return this.issueAuthResult(user);
  }

  /** Best-effort server-side revocation — a missing/already-spent token is not an error. */
  public async logout(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }
    await this.refreshTokenRepo.deleteByHash(hashRefreshToken(rawRefreshToken));
  }

  public async getById(id: string): Promise<PublicUser> {
    const record = await this.repo.findById(id);
    if (!record) {
      throw new NotFoundError('User not found');
    }
    return toPublicUser(record);
  }

  public async createUser(input: CreateUserInput): Promise<PublicUser> {
    const existing = await this.repo.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const created = await this.repo.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
    });

    return toPublicUser(created);
  }

  public async listUsers(params: ListUsersParams): Promise<ListUsersResult> {
    const { items, total } = await this.repo.list(params);
    return { items: items.map(toPublicUser), total };
  }

  public async updateUser(id: string, updates: UpdateUserInput): Promise<PublicUser> {
    const sanitizedUpdates: Partial<Pick<UserRecord, 'role' | 'isActive'>> = {};
    if (updates.role !== undefined) {
      sanitizedUpdates.role = updates.role;
    }
    if (updates.isActive !== undefined) {
      sanitizedUpdates.isActive = updates.isActive;
    }

    const updated = await this.repo.updateById(id, sanitizedUpdates);
    if (!updated) {
      throw new NotFoundError('User not found');
    }
    return toPublicUser(updated);
  }

  private async issueAuthResult(record: UserRecord): Promise<AuthResult> {
    const user = toPublicUser(record);
    const accessToken = signAccessToken({ id: user.id, role: user.role, email: user.email });
    const refreshToken = generateRefreshTokenValue();

    await this.refreshTokenRepo.create({
      userId: user.id,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_COOKIE_MAX_AGE),
    });

    return { user, accessToken, refreshToken };
  }
}
