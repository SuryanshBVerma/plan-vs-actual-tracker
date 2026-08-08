import { Model, Types } from 'mongoose';
import { UserRepository } from '../../application/ports';
import { User } from '../../application/user';

interface UserDocument {
  _id?: Types.ObjectId;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

export class MongoUserRepository implements UserRepository {
  constructor(private readonly model: Model<UserDocument>) {}

  async findByEmail(email: string): Promise<User | null> {
    const user = await this.model.findOne({ email }).lean();
    return user ? this.toUser(user) : null;
  }

  async create(email: string, passwordHash: string): Promise<User> {
    try {
      const user = await this.model.create({ email, passwordHash, createdAt: new Date() });
      return this.toUser(user.toObject());
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw Object.assign(new Error('An account with that email already exists'), { code: 'DUPLICATE' });
      }
      throw error;
    }
  }

  private toUser(document: UserDocument): User {
    return {
      id: document._id?.toString() ?? '',
      email: document.email,
      passwordHash: document.passwordHash,
      createdAt: document.createdAt,
    };
  }
}
