import { Router } from 'express';
import { LockPeriodUseCase, UnlockPeriodUseCase } from '../../../application/use-cases/LockPeriodUseCases';
import { month } from '../validation';

export const createLocksRouter = (lockPeriod: LockPeriodUseCase, unlockPeriod: UnlockPeriodUseCase) => {
  const router = Router();
  router.post('/', async (request, response, next) => {
    try {
      response.status(201).json(await lockPeriod.execute(request.userId!, month.parse(request.body?.month)));
    } catch (error) { next(error); }
  });
  router.delete('/:month', async (request, response, next) => {
    try {
      await unlockPeriod.execute(request.userId!, month.parse(request.params.month));
      response.status(204).send();
    } catch (error) { next(error); }
  });
  return router;
};
