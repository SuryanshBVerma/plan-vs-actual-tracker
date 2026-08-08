import { LockRepository, AuditLogRepository } from '../lock-ports';
import { LockedPeriodError } from '../../domain/services/LockPolicy';

export class LockAlreadyExistsError extends Error {
  readonly code = 'DUPLICATE';
  constructor() { super('Period is already locked'); }
}

export class LockPeriodUseCase {
  constructor(private readonly locks: LockRepository, private readonly audit: AuditLogRepository) {}

  async execute(userId: string, month: string) {
    if (await this.locks.find(userId, month)) throw new LockAlreadyExistsError();
    const lock = await this.locks.create(userId, month, userId);
    await this.audit.record({ userId, action: 'period_locked', targetMonth: month, actorId: userId });
    return lock;
  }
}

export class UnlockPeriodUseCase {
  constructor(private readonly locks: LockRepository, private readonly audit: AuditLogRepository) {}

  async execute(userId: string, month: string) {
    await this.locks.remove(userId, month);
    await this.audit.record({ userId, action: 'period_unlocked', targetMonth: month, actorId: userId });
  }
}

export { LockedPeriodError };
