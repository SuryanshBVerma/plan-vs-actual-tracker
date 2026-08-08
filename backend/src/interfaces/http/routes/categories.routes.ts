import { Router } from 'express';
import { CreateCategoryUseCase, ListCategoriesUseCase } from '../../../application/use-cases/CategoryUseCases';

export const createCategoriesRouter = (
  createCategory: CreateCategoryUseCase,
  listCategories: ListCategoriesUseCase,
) => {
  const router = Router();
  router.get('/', async (request, response, next) => {
    try { response.json(await listCategories.execute(request.userId!)); } catch (error) { next(error); }
  });
  router.post('/', async (request, response, next) => {
    try {
      const name = String(request.body?.name ?? '').trim();
      if (!name) return response.status(400).json({ error: 'name is required', code: 'VALIDATION_ERROR' });
      response.status(201).json(await createCategory.execute(request.userId!, name));
    } catch (error) { next(error); }
  });
  return router;
};
