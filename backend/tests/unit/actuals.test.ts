import { ActualRepository } from '../../src/application/actual-ports';
import { CategoryRepository } from '../../src/application/category-plan-ports';
import { Actual } from '../../src/domain/entities/Actual';
import { Category } from '../../src/domain/entities/Category';
import { ImportActualsCsvUseCase, LogActualUseCase } from '../../src/application/use-cases/ActualUseCases';
import { LockPolicy } from '../../src/domain/services/LockPolicy';

class Categories implements CategoryRepository {
  private readonly category: Category = { id: 'category-1', userId: 'user-1', name: 'Marketing', createdAt: new Date() };
  create() { return Promise.resolve(this.category); }
  listByUser(userId: string) { return Promise.resolve(userId === 'user-1' ? [this.category] : []); }
  findOwned(userId: string, categoryId: string) { return Promise.resolve(userId === 'user-1' && categoryId === this.category.id ? this.category : null); }
}

class Actuals implements ActualRepository {
  private readonly records: Actual[] = [];
  create(input: Omit<Actual, 'id' | 'createdAt'>) {
    const record = { ...input, id: `actual-${this.records.length + 1}`, createdAt: new Date() };
    this.records.push(record);
    return Promise.resolve(record);
  }
  listByUser() { return Promise.resolve(this.records); }
  existsByImportHash(_userId: string, importHash: string) { return Promise.resolve(this.records.some((actual) => actual.importHash === importHash)); }
}

describe('ImportActualsCsvUseCase', () => {
  test('imports valid rows, skips duplicates, and reports invalid categories', async () => {
    const useCase = new ImportActualsCsvUseCase(new Categories(), new Actuals(), new LockPolicy({ isLocked: async () => false }));
    const csv = 'month,category,amount\n2026-01,Marketing,4800\n2026-01,Unknown,10';

    await expect(useCase.execute('user-1', csv)).resolves.toEqual({
      imported: 1,
      skipped: 0,
      errors: [{ row: 3, message: 'Unknown category: Unknown' }],
    });
  });

  test('re-uploading the same CSV is idempotent', async () => {
    const actuals = new Actuals();
    const useCase = new ImportActualsCsvUseCase(new Categories(), actuals, new LockPolicy({ isLocked: async () => false }));
    const csv = 'month,category,amount\n2026-01,Marketing,4800';

    await useCase.execute('user-1', csv);
    await expect(useCase.execute('user-1', csv)).resolves.toEqual({ imported: 0, skipped: 1, errors: [] });
  });
});

test('manual actual entries do not require or reuse an import hash', async () => {
  const actuals = new Actuals();
  const useCase = new LogActualUseCase(new Categories(), actuals, new LockPolicy({ isLocked: async () => false }));

  await useCase.execute('user-1', 'category-1', '2026-01', 4800);
  await expect(useCase.execute('user-1', 'category-1', '2026-01', 1200)).resolves.toMatchObject({
    amount: 1200,
    source: 'manual',
  });
});
