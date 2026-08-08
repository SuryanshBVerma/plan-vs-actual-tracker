import request from 'supertest';
import { UserRepository } from '../../src/application/ports';
import { User } from '../../src/application/user';
import { createApp } from '../../src/app';

class Users implements UserRepository {
  private users: User[] = [];
  findByEmail(email: string) { return Promise.resolve(this.users.find((user) => user.email === email) ?? null); }
  create(email: string, passwordHash: string) { const user = { id: 'integration-user', email, passwordHash, createdAt: new Date() }; this.users.push(user); return Promise.resolve(user); }
}

test('health stays public while the API requires authentication', async () => {
  const app = createApp({ users: new Users(), jwtSecret: 'integration-secret' });
  expect((await request(app).get('/health')).status).toBe(200);
  expect((await request(app).get('/api/me')).status).toBe(401);
  const signup = await request(app).post('/api/auth/signup').send({ email: 'integration@example.com', password: 'password123' });
  expect((await request(app).get('/api/me').set('Authorization', `Bearer ${signup.body.token}`)).body.userId).toBe('integration-user');
});
