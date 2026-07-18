import type { Types } from 'mongoose';
import { UserModel } from './users.model.js';
import type { UserRole } from './users.types.js';

export interface UserRecord {
  _id: Types.ObjectId;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserRecordWithPassword extends UserRecord {
  passwordHash: string;
}

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface ListUsersParams {
  page: number;
  limit: number;
  role?: UserRole;
}

export class UsersRepository {
  public findByEmail(email: string): Promise<UserRecord | null> {
    return UserModel.findOne({ email }).lean<UserRecord>().exec();
  }

  public findByEmailWithPassword(email: string): Promise<UserRecordWithPassword | null> {
    return UserModel.findOne({ email })
      .select('+passwordHash')
      .lean<UserRecordWithPassword>()
      .exec();
  }

  public findById(id: string): Promise<UserRecord | null> {
    return UserModel.findById(id).lean<UserRecord>().exec();
  }

  public async create(data: CreateUserData): Promise<UserRecord> {
    const created = await UserModel.create(data);
    return {
      _id: created._id,
      name: created.name,
      email: created.email,
      role: created.role,
      isActive: created.isActive,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    };
  }

  public async list(params: ListUsersParams): Promise<{ items: UserRecord[]; total: number }> {
    const filter = params.role ? { role: params.role } : {};
    const [items, total] = await Promise.all([
      UserModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((params.page - 1) * params.limit)
        .limit(params.limit)
        .lean<UserRecord[]>()
        .exec(),
      UserModel.countDocuments(filter).exec(),
    ]);
    return { items, total };
  }

  public updateById(
    id: string,
    updates: Partial<Pick<UserRecord, 'role' | 'isActive'>>,
  ): Promise<UserRecord | null> {
    return UserModel.findByIdAndUpdate(id, updates, { new: true, runValidators: true })
      .lean<UserRecord>()
      .exec();
  }
}
