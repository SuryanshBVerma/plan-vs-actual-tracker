import { Category } from '../domain/entities/Category';
import { Plan } from '../domain/entities/Plan';

export interface CategoryRepository {
  create(userId: string, name: string): Promise<Category>;
  listByUser(userId: string): Promise<Category[]>;
  findOwned(userId: string, categoryId: string): Promise<Category | null>;
}

export interface PlanRepository {
  create(input: Omit<Plan, 'id' | 'createdAt' | 'updatedAt'>): Promise<Plan>;
  listByUser(userId: string, month?: string): Promise<Plan[]>;
  findOwned(userId: string, planId: string): Promise<Plan | null>;
  update(userId: string, planId: string, month: string, targetAmount: number): Promise<Plan | null>;
}
