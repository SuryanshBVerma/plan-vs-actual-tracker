import express from 'express';
import cors from 'cors';
import { LoginUseCase } from './application/use-cases/LoginUseCase';
import { SignupUseCase } from './application/use-cases/SignupUseCase';
import { BcryptPasswordHasher } from './infrastructure/auth/BcryptPasswordHasher';
import { JwtTokenService } from './infrastructure/auth/JwtTokenService';
import { MongoUserRepository } from './infrastructure/repositories/MongoUserRepository';
import { UserModel } from './infrastructure/repositories/models';
import { requireAuth } from './interfaces/http/middleware/requireAuth';
import { createAuthRouter } from './interfaces/http/routes/auth.routes';
import { UserRepository } from './application/ports';
import { CategoryRepository, PlanRepository } from './application/category-plan-ports';
import { CreateCategoryUseCase, ListCategoriesUseCase } from './application/use-cases/CategoryUseCases';
import { CreatePlanUseCase, ListPlansUseCase, UpdatePlanUseCase } from './application/use-cases/PlanUseCases';
import { LockPolicy } from './domain/services/LockPolicy';
import { MongoCategoryRepository } from './infrastructure/repositories/MongoCategoryRepository';
import { MongoPlanRepository } from './infrastructure/repositories/MongoPlanRepository';
import { CategoryModel, PlanModel } from './infrastructure/repositories/models';
import { createCategoriesRouter } from './interfaces/http/routes/categories.routes';
import { createPlansRouter } from './interfaces/http/routes/plans.routes';

export interface AppDependencies {
  users?: UserRepository;
  categories?: CategoryRepository;
  plans?: PlanRepository;
  lockPolicy?: LockPolicy;
  jwtSecret?: string;
}

export const createApp = (dependencies: AppDependencies = {}) => {
  const app = express();
  const users = dependencies.users ?? new MongoUserRepository(UserModel);
  const categories = dependencies.categories ?? new MongoCategoryRepository(CategoryModel);
  const plans = dependencies.plans ?? new MongoPlanRepository(PlanModel);
  const lockPolicy = dependencies.lockPolicy ?? new LockPolicy({ isLocked: async () => false });
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService(dependencies.jwtSecret ?? process.env.JWT_SECRET ?? 'dev-secret');
  const signup = new SignupUseCase(users, passwordHasher, tokenService);
  const login = new LoginUseCase(users, passwordHasher, tokenService);
  const createCategory = new CreateCategoryUseCase(categories);
  const listCategories = new ListCategoriesUseCase(categories);
  const createPlan = new CreatePlanUseCase(categories, plans, lockPolicy);
  const listPlans = new ListPlansUseCase(plans);
  const updatePlan = new UpdatePlanUseCase(plans, lockPolicy);

  app.use(cors());
  app.use(express.json());

  app.get('/health', (_request, response) => {
    response.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(signup, login));
  app.use('/api', requireAuth(tokenService));

  app.use('/api/categories', createCategoriesRouter(createCategory, listCategories));
  app.use('/api/plans', createPlansRouter(createPlan, listPlans, updatePlan));

  app.get('/api/me', (request, response) => {
    response.json({ userId: request.userId });
  });

  app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    const code = (error as { code?: string }).code;
    const status = code === 'VALIDATION_ERROR' || error instanceof Error && error.name === 'ZodError'
      ? 400
      : code === 'DUPLICATE'
        ? 409
          : code === 'NOT_FOUND'
            ? 404
            : code === 'PERIOD_LOCKED'
              ? 409
        : code === 'UNAUTHORIZED'
          ? 401
          : 500;
    response.status(status).json({
      error: error instanceof Error ? error.message : 'Internal server error',
      code: code ?? 'INTERNAL_ERROR',
    });
  });

  return app;
};
