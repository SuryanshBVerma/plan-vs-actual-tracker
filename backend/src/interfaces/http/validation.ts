import { z } from 'zod';

export const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'month must use YYYY-MM format');
export const amount = z.number().finite().nonnegative();

export const planInput = z.object({
  categoryId: z.string().min(1),
  month,
  targetAmount: amount,
});
