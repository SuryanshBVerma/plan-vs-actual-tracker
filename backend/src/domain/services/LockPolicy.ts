export interface LockedPeriodReader {
  isLocked(userId: string, month: string): Promise<boolean>;
}

export class LockedPeriodError extends Error {
  readonly code = 'PERIOD_LOCKED';

  constructor(month: string) {
    super(`Period ${month} is locked and cannot be edited`);
    this.name = 'LockedPeriodError';
  }
}

export class LockPolicy {
  constructor(private readonly lockedPeriodReader: LockedPeriodReader) {}

  async assertUnlocked(userId: string, month: string): Promise<void> {
    if (await this.lockedPeriodReader.isLocked(userId, month)) {
      throw new LockedPeriodError(month);
    }
  }
}
