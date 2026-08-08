import request from 'supertest';
import { CategoryRepository, PlanRepository } from '../../src/application/category-plan-ports';
import { UserRepository } from '../../src/application/ports';
import { AuditLogRepository, LockRepository } from '../../src/application/lock-ports';
import { User } from '../../src/application/user';
import { Category } from '../../src/domain/entities/Category';
import { LockedPeriod } from '../../src/domain/entities/LockedPeriod';
import { Plan } from '../../src/domain/entities/Plan';
import { createApp } from '../../src/app';

class Users implements UserRepository {
  private users: User[] = [];
  findByEmail(email: string) { return Promise.resolve(this.users.find((user) => user.email === email) ?? null); }
  create(email: string, passwordHash: string) { const user = { id: 'user-1', email, passwordHash, createdAt: new Date() }; this.users.push(user); return Promise.resolve(user); }
}
class Categories implements CategoryRepository {
  private readonly category: Category = { id: 'category-1', userId: 'user-1', name: 'Marketing', createdAt: new Date() };
  create() { return Promise.resolve(this.category); }
  listByUser() { return Promise.resolve([this.category]); }
  findOwned() { return Promise.resolve(this.category); }
}
class Plans implements PlanRepository {
  private plan?: Plan;
  create(input: Omit<Plan, 'id' | 'createdAt' | 'updatedAt'>) { const now = new Date(); this.plan = { ...input, id: 'plan-1', createdAt: now, updatedAt: now }; return Promise.resolve(this.plan); }
  listByUser() { return Promise.resolve(this.plan ? [this.plan] : []); }
  findOwned() { return Promise.resolve(this.plan ?? null); }
  update(_userId: string, _planId: string, month: string, targetAmount: number) { if (!this.plan) return Promise.resolve(null); this.plan = { ...this.plan, month, targetAmount, updatedAt: new Date() }; return Promise.resolve(this.plan); }
}
class Locks implements LockRepository {
  private lock?: LockedPeriod;
  find() { return Promise.resolve(this.lock ?? null); }
  create(userId: string, month: string, lockedBy: string) { this.lock = { id: 'lock-1', userId, month, lockedBy, lockedAt: new Date() }; return Promise.resolve(this.lock); }
  remove() { const existed = Boolean(this.lock); this.lock = undefined; return Promise.resolve(existed); }
}
class Audit implements AuditLogRepository {
  entries: Array<{ action: string; targetMonth: string }> = [];
  record(input: { action: 'period_locked' | 'period_unlocked'; targetMonth: string }) { this.entries.push(input); return Promise.resolve(); }
}

test('lock API blocks a direct plan update and records an audit event', async () => {
  const audit = new Audit();
  const app = createApp({ users: new Users(), categories: new Categories(), plans: new Plans(), locks: new Locks(), auditLogs: audit });
  const signup = await request(app).post('/api/auth/signup').send({ email: 'lock@example.com', password: 'password123' });
  const token = signup.body.token;
  const category = await request(app).post('/api/categories').set('Authorization', `Bearer ${token}`).send({ name: 'Marketing' });
  const plan = await request(app).post('/api/plans').set('Authorization', `Bearer ${token}`).send({ categoryId: category.body.id, month: '2026-01', targetAmount: 100 });

  expect((await request(app).post('/api/locks').set('Authorization', `Bearer ${token}`).send({ month: '2026-01' })).status).toBe(201);
  const update = await request(app).put(`/api/plans/${plan.body.id}`).set('Authorization', `Bearer ${token}`).send({ categoryId: category.body.id, month: '2026-01', targetAmount: 200 });

  expect(update.status).toBe(409);
  expect(update.body.code).toBe('PERIOD_LOCKED');
  expect(audit.entries).toEqual([{ action: 'period_locked', targetMonth: '2026-01', userId: 'user-1', actorId: 'user-1' }]);
});
