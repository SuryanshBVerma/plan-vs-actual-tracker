import { Router } from 'express';
import multer from 'multer';
import { amount, month } from '../validation';
import { ImportActualsCsvUseCase, ListActualsUseCase, LogActualUseCase } from '../../../application/use-cases/ActualUseCases';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

export const createActualsRouter = (
  logActual: LogActualUseCase,
  listActuals: ListActualsUseCase,
  importActuals: ImportActualsCsvUseCase,
) => {
  const router = Router();
  router.get('/', async (request, response, next) => {
    try {
      const period = request.query.month === undefined ? undefined : month.parse(request.query.month);
      response.json(await listActuals.execute(request.userId!, period));
    } catch (error) { next(error); }
  });
  router.post('/', async (request, response, next) => {
    try {
      const categoryId = String(request.body?.categoryId ?? '');
      const period = month.parse(request.body?.month);
      const numericAmount = amount.parse(request.body?.amount);
      response.status(201).json(await logActual.execute(request.userId!, categoryId, period, numericAmount, request.body?.note));
    } catch (error) { next(error); }
  });
  router.post('/import', upload.single('file'), async (request, response, next) => {
    try {
      if (!request.file) return response.status(400).json({ error: 'CSV file is required', code: 'VALIDATION_ERROR' });
      response.json(await importActuals.execute(request.userId!, request.file.buffer.toString('utf8')));
    } catch (error) { next(error); }
  });
  return router;
};
