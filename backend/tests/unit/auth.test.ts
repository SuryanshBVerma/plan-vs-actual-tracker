import request from 'supertest';
import { UserRepository } from '../../src/application/ports';
import { User } from '../../src/application/user';
import { createApp } from '../../src/app';

class InMemoryUserRepository implements UserRepository {
  private users: User[] = [];

  findByEmail(email: string) {
    return Promise.resolve(this.users.find((user) => user.email === email) ?? null);
  }

  create(email: string, passwordHash: string) {
    const user = { id: `user-${this.users.length + 1}`, email, passwordHash, createdAt: new Date() };
    this.users.push(user);
    return Promise.resolve(user);
  }
}

describe('authentication routes', () => {
  const app = createApp({ users: new InMemoryUserRepository(), jwtSecret: 'test-secret' });

  test('signup returns a token and user', async () => {
    const response = await request(app)
      .post('/api/auth/signup')
      .send({ email: 'user@example.com', password: 'password123' });

    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe('user@example.com');
    expect(response.body.token).toBeUndefined();
    expect(response.headers.authorization).toMatch(/^Bearer .+$/);
  });

  test('duplicate email returns 409', async () => {
    const response = await request(app)
      .post('/api/auth/signup')
      .send({ email: 'user@example.com', password: 'password123' });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('DUPLICATE');
  });

  test('wrong password returns 401', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@example.com', password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('UNAUTHORIZED');
  });

  test('protected route rejects missing token and accepts a valid token', async () => {
    const unauthorized = await request(app).get('/api/me');
    expect(unauthorized.status).toBe(401);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@example.com', password: 'password123' });
    const authorized = await request(app)
      .get('/api/me')
      .set('Authorization', login.headers.authorization);

    expect(authorized.status).toBe(200);
    expect(authorized.body.userId).toBe('user-1');
  });
});
