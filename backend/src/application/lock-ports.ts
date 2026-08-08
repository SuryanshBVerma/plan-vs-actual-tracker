import { LockedPeriod } from '../domain/entities/LockedPeriod';

export interface LockRepository {
  find(userId: string, month: string): Promise<LockedPeriod | null>;
  create(userId: string, month: string, lockedBy: string): Promise<LockedPeriod>;
  remove(userId: string, month: string): Promise<boolean>;
}

export interface AuditLogRepository {
  record(input: { userId: string; action: 'period_locked' | 'period_unlocked'; targetMonth: string; actorId: string }): Promise<void>;
}
