import { Model } from 'mongoose';
import { AuditLogRepository } from '../../application/lock-ports';

export class MongoAuditLogRepository implements AuditLogRepository {
  constructor(private readonly model: Model<any>) {}
  async record(input: { userId: string; action: 'period_locked' | 'period_unlocked'; targetMonth: string; actorId: string }) {
    await this.model.create({ ...input, timestamp: new Date() });
  }
}
