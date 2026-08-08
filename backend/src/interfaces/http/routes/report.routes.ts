import { Router } from 'express';
import { GenerateReportUseCase } from '../../../application/use-cases/GenerateReportUseCase';
import { month } from '../validation';

export const createReportRouter = (generateReport: GenerateReportUseCase) => {
  const router = Router();
  router.get('/', async (request, response, next) => {
    try {
      const from = month.parse(request.query.from);
      const to = month.parse(request.query.to);
      if (from > to) return response.status(400).json({ error: 'from must be before or equal to to', code: 'VALIDATION_ERROR' });
      response.json(await generateReport.execute(request.userId!, from, to));
    } catch (error) { next(error); }
  });
  return router;
};
