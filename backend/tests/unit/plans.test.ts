import request from 'supertest';
import { CategoryRepository, PlanRepository } from '../../src/application/category-plan-ports';
import { UserRepository } from '../../src/application/ports';
import { User } from '../../src/application/user';
import { Category } from '../../src/domain/entities/Category';
import { Plan } from '../../src/domain/entities/Plan';
import { LockPolicy } from '../../src/domain/services/LockPolicy';
import { createApp } from '../../src/app';

class MemoryCategories implements CategoryRepository {
  private categories: Category[] = [];
  async create(userId: string, name: string) {
    const category = { id: `category-${this.categories.length + 1}`, userId, name, createdAt: new Date() };
    this.categories.push(category);
    return category;
  }
  listByUser(userId: string) { return Promise.resolve(this.categories.filter((category) => category.userId === userId)); }
  findOwned(userId: string, categoryId: string) { return Promise.resolve(this.categories.find((category) => category.userId === userId && category.id === categoryId) ?? null); }
}

class MemoryPlans implements PlanRepository {
  private plans: Plan[] = [];
  async create(input: Omit<Plan, 'id' | 'createdAt' | 'updatedAt'>) {
    const now = new Date();
    const plan = { ...input, id: `plan-${this.plans.length + 1}`, createdAt: now, updatedAt: now };
    this.plans.push(plan);
    return plan;
  }
  listByUser(userId: string, month?: string) { return Promise.resolve(this.plans.filter((plan) => plan.userId === userId && (!month || plan.month === month))); }
  findOwned(userId: string, planId: string) { return Promise.resolve(this.plans.find((plan) => plan.userId === userId && plan.id === planId) ?? null); }
  async update(userId: string, planId: string, month: string, targetAmount: number) {
    const plan = this.plans.find((candidate) => candidate.userId === userId && candidate.id === planId);
    if (!plan) return null;
    plan.month = month;
    plan.targetAmount = targetAmount;
    plan.updatedAt = new Date();
    return plan;
  }
}

class MemoryUsers implements UserRepository {
  private users: User[] = [];
  findByEmail(email: string) { return Promise.resolve(this.users.find((user) => user.email === email) ?? null); }
  create(email: string, passwordHash: string) {
    const user = { id: `user-${this.users.length + 1}`, email, passwordHash, createdAt: new Date() };
    this.users.push(user);
    return Promise.resolve(user);
  }
}

describe('category and plan routes', () => {
  const categories = new MemoryCategories();
  const plans = new MemoryPlans();
  const users = new MemoryUsers();
  const app = createApp({ users, categories, plans, lockPolicy: new LockPolicy({ isLocked: async (_userId, month) => month === '2026-02' }), jwtSecret: 'test-secret' });

  async function signup(email: string) {
    const response = await request(app).post('/api/auth/signup').send({ email, password: 'password123' });
    return response.body.token as string;
  }

  test('creates and lists only the current user categories', async () => {
    const token = await signup('owner@example.com');
    await request(app).post('/api/categories').set('Authorization', `Bearer ${token}`).send({ name: 'Marketing' });
    const response = await request(app).get('/api/categories').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
  });

  test('rejects invalid month with a specific 400 response', async () => {
    const token = await signup('month@example.com');
    const category = await request(app).post('/api/categories').set('Authorization', `Bearer ${token}`).send({ name: 'Payroll' });
    const response = await request(app).post('/api/plans').set('Authorization', `Bearer ${token}`).send({ categoryId: category.body.id, month: 'January', targetAmount: 100 });
    expect(response.status).toBe(400);
    expect(response.body.error).toContain('YYYY-MM');
  });

  test('does not allow a plan for another user category', async () => {
    const ownerToken = await signup('category-owner@example.com');
    const otherToken = await signup('other-owner@example.com');
    const category = await request(app).post('/api/categories').set('Authorization', `Bearer ${ownerToken}`).send({ name: 'Private' });
    const response = await request(app).post('/api/plans').set('Authorization', `Bearer ${otherToken}`).send({ categoryId: category.body.id, month: '2026-01', targetAmount: 100 });
    expect(response.status).toBe(404);
  });

  test('rejects a plan update for a locked month', async () => {
    const token = await signup('locked@example.com');
    const category = await request(app).post('/api/categories').set('Authorization', `Bearer ${token}`).send({ name: 'Locked' });
    const plan = await request(app).post('/api/plans').set('Authorization', `Bearer ${token}`).send({ categoryId: category.body.id, month: '2026-01', targetAmount: 100 });
    const response = await request(app).put(`/api/plans/${plan.body.id}`).set('Authorization', `Bearer ${token}`).send({ categoryId: category.body.id, month: '2026-02', targetAmount: 200 });
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('PERIOD_LOCKED');
  });
});
