import { createHash } from 'crypto';
import { parse } from 'csv-parse/sync';
import { ActualRepository } from '../actual-ports';
import { CategoryRepository } from '../category-plan-ports';
import { LockPolicy } from '../../domain/services/LockPolicy';
import { month } from '../../interfaces/http/validation';

export class ActualCategoryNotFoundError extends Error {
  readonly code = 'NOT_FOUND';
  constructor() { super('Category not found'); }
}

export interface CsvImportResult {
  imported: number;
  skipped: number;
  errors: Array<{ row: number; message: string }>;
}

export class LogActualUseCase {
  constructor(
    private readonly categories: CategoryRepository,
    private readonly actuals: ActualRepository,
    private readonly lockPolicy: LockPolicy,
  ) {}

  async execute(userId: string, categoryId: string, period: string, amount: number, note?: string) {
    if (!(await this.categories.findOwned(userId, categoryId))) throw new ActualCategoryNotFoundError();
    await this.lockPolicy.assertUnlocked(userId, period);
    return this.actuals.create({ userId, categoryId, month: period, amount, note, source: 'manual' });
  }
}

export class ListActualsUseCase {
  constructor(private readonly actuals: ActualRepository) {}
  execute(userId: string, period?: string) { return this.actuals.listByUser(userId, period); }
}

export class ImportActualsCsvUseCase {
  constructor(
    private readonly categories: CategoryRepository,
    private readonly actuals: ActualRepository,
    private readonly lockPolicy: LockPolicy,
  ) {}

  async execute(userId: string, csv: string): Promise<CsvImportResult> {
    const result: CsvImportResult = { imported: 0, skipped: 0, errors: [] };
    let rows: Array<Record<string, string>>;
    try {
      rows = parse(csv, { columns: true, skip_empty_lines: true, trim: true });
    } catch {
      result.errors.push({ row: 1, message: 'Invalid CSV format' });
      return result;
    }

    for (const [index, row] of rows.entries()) {
      const rowNumber = index + 2;
      const period = row.month;
      const categoryName = row.category;
      const numericAmount = Number(row.amount);
      const monthResult = month.safeParse(period);
      if (!monthResult.success) {
        result.errors.push({ row: rowNumber, message: 'month must use YYYY-MM format' });
        continue;
      }
      if (!Number.isFinite(numericAmount) || numericAmount < 0) {
        result.errors.push({ row: rowNumber, message: 'amount must be a non-negative number' });
        continue;
      }
      const category = (await this.categories.listByUser(userId)).find((candidate) => candidate.name === categoryName);
      if (!category) {
        result.errors.push({ row: rowNumber, message: `Unknown category: ${categoryName}` });
        continue;
      }
      try {
        await this.lockPolicy.assertUnlocked(userId, period);
      } catch (error) {
        result.errors.push({ row: rowNumber, message: error instanceof Error ? error.message : 'Period is locked' });
        continue;
      }
      const importHash = createHash('sha256').update(`${userId}${period}${categoryName}${numericAmount}`).digest('hex');
      if (await this.actuals.existsByImportHash(userId, importHash)) {
        result.skipped += 1;
        continue;
      }
      await this.actuals.create({ userId, categoryId: category.id, month: period, amount: numericAmount, source: 'csv_import', importHash });
      result.imported += 1;
    }
    return result;
  }
}
