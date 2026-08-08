import { GenerateReportUseCase } from '../../src/application/use-cases/GenerateReportUseCase';
import { VarianceCalculator } from '../../src/domain/services/VarianceCalculator';

test('report returns server-calculated rows and monthly net variance', async () => {
  const report = new GenerateReportUseCase(
    { listByUser: async () => [
      { id: 'marketing', userId: 'user-1', name: 'Marketing', createdAt: new Date() },
      { id: 'payroll', userId: 'user-1', name: 'Payroll', createdAt: new Date() },
    ] } as never,
    { listByUser: async () => [
      { id: 'p1', userId: 'user-1', categoryId: 'marketing', month: '2026-01', targetAmount: 5000, createdAt: new Date(), updatedAt: new Date() },
      { id: 'p2', userId: 'user-1', categoryId: 'payroll', month: '2026-01', targetAmount: 20000, createdAt: new Date(), updatedAt: new Date() },
      { id: 'p3', userId: 'user-1', categoryId: 'marketing', month: '2026-02', targetAmount: 5000, createdAt: new Date(), updatedAt: new Date() },
      { id: 'p4', userId: 'user-1', categoryId: 'payroll', month: '2026-02', targetAmount: 20000, createdAt: new Date(), updatedAt: new Date() },
    ] } as never,
    { listByUser: async () => [
      { id: 'a1', userId: 'user-1', categoryId: 'marketing', month: '2026-01', amount: 4800, source: 'manual', createdAt: new Date() },
      { id: 'a2', userId: 'user-1', categoryId: 'payroll', month: '2026-01', amount: 20500, source: 'manual', createdAt: new Date() },
      { id: 'a3', userId: 'user-1', categoryId: 'payroll', month: '2026-02', amount: 19800, source: 'manual', createdAt: new Date() },
    ] } as never,
    new VarianceCalculator(),
  );

  await expect(report.execute('user-1', '2026-01', '2026-02')).resolves.toEqual({
    rows: [
      { category: 'Marketing', month: '2026-01', plan: 5000, actual: 4800, variance: -200, variancePct: -4 },
      { category: 'Payroll', month: '2026-01', plan: 20000, actual: 20500, variance: 500, variancePct: 2.5 },
      { category: 'Marketing', month: '2026-02', plan: 5000, actual: null, variance: null, variancePct: null },
      { category: 'Payroll', month: '2026-02', plan: 20000, actual: 19800, variance: -200, variancePct: -1 },
    ],
    chart: {
      type: 'monthlyNetVariance',
      data: [{ month: '2026-01', netVariance: 300 }, { month: '2026-02', netVariance: -200 }],
    },
  });
});
