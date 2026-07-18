import type { Types } from 'mongoose';
import { RefreshTokenModel } from './refresh-token.model.js';

export interface RefreshTokenRecord {
  userId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
}

export interface CreateRefreshTokenData {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export class RefreshTokenRepository {
  public async create(data: CreateRefreshTokenData): Promise<void> {
    await RefreshTokenModel.create(data);
  }

  public findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    return RefreshTokenModel.findOne({ tokenHash }).lean<RefreshTokenRecord>().exec();
  }

  public async deleteByHash(tokenHash: string): Promise<void> {
    await RefreshTokenModel.deleteOne({ tokenHash }).exec();
  }

  public async deleteAllForUser(userId: string): Promise<void> {
    await RefreshTokenModel.deleteMany({ userId }).exec();
  }
}
