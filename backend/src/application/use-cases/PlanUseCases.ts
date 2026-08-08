import { CategoryRepository, PlanRepository } from '../category-plan-ports';
import { LockPolicy } from '../../domain/services/LockPolicy';

export class CategoryNotFoundError extends Error {
  readonly code = 'NOT_FOUND';

  constructor() {
    super('Category not found');
  }
}

export class PlanNotFoundError extends Error {
  readonly code = 'NOT_FOUND';

  constructor() {
    super('Plan not found');
  }
}

export class CreatePlanUseCase {
  constructor(
    private readonly categories: CategoryRepository,
    private readonly plans: PlanRepository,
    private readonly lockPolicy: LockPolicy,
  ) {}

  async execute(userId: string, categoryId: string, month: string, targetAmount: number) {
    if (!(await this.categories.findOwned(userId, categoryId))) throw new CategoryNotFoundError();
    await this.lockPolicy.assertUnlocked(userId, month);
    return this.plans.create({ userId, categoryId, month, targetAmount });
  }
}

export class ListPlansUseCase {
  constructor(private readonly plans: PlanRepository) {}

  execute(userId: string, month?: string) {
    return this.plans.listByUser(userId, month);
  }
}

export class UpdatePlanUseCase {
  constructor(
    private readonly plans: PlanRepository,
    private readonly lockPolicy: LockPolicy,
  ) {}

  async execute(userId: string, planId: string, month: string, targetAmount: number) {
    const plan = await this.plans.findOwned(userId, planId);
    if (!plan) throw new PlanNotFoundError();
    await this.lockPolicy.assertUnlocked(userId, month);
    const updated = await this.plans.update(userId, planId, month, targetAmount);
    if (!updated) throw new PlanNotFoundError();
    return updated;
  }
}
