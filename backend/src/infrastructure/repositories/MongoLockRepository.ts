import { Model, Types } from 'mongoose';
import { LockRepository } from '../../application/lock-ports';
import { LockedPeriod } from '../../domain/entities/LockedPeriod';

export class MongoLockRepository implements LockRepository {
  constructor(private readonly model: Model<any>) {}

  async find(userId: string, month: string) {
    const document = await this.model.findOne({ userId, month }).lean();
    return document ? this.toLock(document) : null;
  }

  async create(userId: string, month: string, lockedBy: string) {
    try {
      const document = await this.model.create({ userId, month, lockedAt: new Date(), lockedBy });
      return this.toLock(document.toObject());
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw Object.assign(new Error('Period is already locked'), { code: 'DUPLICATE' });
      throw error;
    }
  }

  async remove(userId: string, month: string) {
    const result = await this.model.deleteOne({ userId, month });
    return result.deletedCount > 0;
  }

  private toLock(document: any): LockedPeriod {
    return { id: document._id.toString(), userId: document.userId.toString(), month: document.month, lockedAt: document.lockedAt, lockedBy: document.lockedBy.toString() };
  }
}
