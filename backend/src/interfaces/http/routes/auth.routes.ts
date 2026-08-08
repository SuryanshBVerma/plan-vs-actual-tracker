import { Router } from 'express';
import { z } from 'zod';
import { LoginUseCase } from '../../../application/use-cases/LoginUseCase';
import { SignupUseCase } from '../../../application/use-cases/SignupUseCase';

const credentials = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const createAuthRouter = (signup: SignupUseCase, login: LoginUseCase) => {
  const router = Router();

  router.post('/signup', async (request, response, next) => {
    try {
      const input = credentials.parse(request.body);
      const result = await signup.execute(input.email.toLowerCase(), input.password);
      response.setHeader('Authorization', `Bearer ${result.token}`);
      response.status(201).json({ user: result.user });
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', async (request, response, next) => {
    try {
      const input = credentials.parse(request.body);
      const result = await login.execute(input.email.toLowerCase(), input.password);
      response.setHeader('Authorization', `Bearer ${result.token}`);
      response.json({ user: result.user });
    } catch (error) {
      next(error);
    }
  });

  return router;
};
