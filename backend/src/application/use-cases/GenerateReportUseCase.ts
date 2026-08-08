import { ActualRepository } from '../actual-ports';
import { CategoryRepository, PlanRepository } from '../category-plan-ports';
import { VarianceCalculator } from '../../domain/services/VarianceCalculator';

export class GenerateReportUseCase {
  constructor(
    private readonly categories: CategoryRepository,
    private readonly plans: PlanRepository,
    private readonly actuals: ActualRepository,
    private readonly varianceCalculator: VarianceCalculator,
  ) {}

  async execute(userId: string, from: string, to: string) {
    const [categories, plans, actuals] = await Promise.all([
      this.categories.listByUser(userId),
      this.plans.listByUser(userId),
      this.actuals.listByUser(userId),
    ]);
    const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
    const rows = plans
      .filter((plan) => plan.month >= from && plan.month <= to)
      .sort((left, right) => left.month.localeCompare(right.month) || left.categoryId.localeCompare(right.categoryId))
      .map((plan) => {
        const actual = actuals
          .filter((entry) => entry.categoryId === plan.categoryId && entry.month === plan.month)
          .reduce((total, entry) => total + entry.amount, 0);
        const hasActual = actuals.some((entry) => entry.categoryId === plan.categoryId && entry.month === plan.month);
        return {
          category: categoryNames.get(plan.categoryId) ?? 'Unknown',
          month: plan.month,
          ...this.varianceCalculator.calculate({ plan: plan.targetAmount, actual: hasActual ? actual : null }),
        };
      });
    const chart = [...new Set(rows.map((row) => row.month))].map((month) => ({
      month,
      netVariance: rows.filter((row) => row.month === month).reduce((total, row) => total + (row.variance ?? 0), 0),
    }));
    return { rows, chart: { type: 'monthlyNetVariance', data: chart } };
  }
}
