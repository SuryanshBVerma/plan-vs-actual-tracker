import { CategoryRepository } from '../category-plan-ports';

export class CreateCategoryUseCase {
  constructor(private readonly categories: CategoryRepository) {}

  execute(userId: string, name: string) {
    return this.categories.create(userId, name.trim());
  }
}

export class ListCategoriesUseCase {
  constructor(private readonly categories: CategoryRepository) {}

  execute(userId: string) {
    return this.categories.listByUser(userId);
  }
}
