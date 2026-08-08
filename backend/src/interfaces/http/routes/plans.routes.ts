import { Router } from 'express';
import { z } from 'zod';
import { CreatePlanUseCase, ListPlansUseCase, UpdatePlanUseCase } from '../../../application/use-cases/PlanUseCases';
import { planInput, month } from '../validation';

export const createPlansRouter = (
  createPlan: CreatePlanUseCase,
  listPlans: ListPlansUseCase,
  updatePlan: UpdatePlanUseCase,
) => {
  const router = Router();
  router.get('/', async (request, response, next) => {
    try {
      const parsedMonth = request.query.month === undefined ? undefined : month.parse(request.query.month);
      response.json(await listPlans.execute(request.userId!, parsedMonth));
    } catch (error) { next(error); }
  });
  router.post('/', async (request, response, next) => {
    try {
      const input = planInput.parse(request.body);
      response.status(201).json(await createPlan.execute(request.userId!, input.categoryId, input.month, input.targetAmount));
    } catch (error) { next(error); }
  });
  router.put('/:id', async (request, response, next) => {
    try {
      const input = planInput.parse(request.body);
      response.json(await updatePlan.execute(request.userId!, request.params.id, input.month, input.targetAmount));
    } catch (error) { next(error); }
  });
  return router;
};
