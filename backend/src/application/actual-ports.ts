import { Actual } from '../domain/entities/Actual';

export interface ActualRepository {
  create(input: Omit<Actual, 'id' | 'createdAt'>): Promise<Actual>;
  listByUser(userId: string, month?: string): Promise<Actual[]>;
  existsByImportHash(userId: string, importHash: string): Promise<boolean>;
}
