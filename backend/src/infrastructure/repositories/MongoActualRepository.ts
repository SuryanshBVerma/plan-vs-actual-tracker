import { Model } from 'mongoose';
import { ActualRepository } from '../../application/actual-ports';
import { Actual } from '../../domain/entities/Actual';

export class MongoActualRepository implements ActualRepository {
  constructor(private readonly model: Model<any>) {}

  async create(input: Omit<Actual, 'id' | 'createdAt'>) {
    try {
      const document = await this.model.create({ ...input, createdAt: new Date() });
      return this.toActual(document.toObject());
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        const message = input.importHash ? 'Actual already imported' : 'Actual already exists';
        throw Object.assign(new Error(message), { code: 'DUPLICATE' });
      }
      throw error;
    }
  }

  async listByUser(userId: string, month?: string) {
    const documents = await this.model.find(month ? { userId, month } : { userId }).sort({ month: 1, createdAt: 1 }).lean();
    return documents.map((document) => this.toActual(document));
  }

  existsByImportHash(userId: string, importHash: string) {
    return this.model.exists({ userId, importHash }).then(Boolean);
  }

  private toActual(document: any): Actual {
    return { id: document._id.toString(), userId: document.userId.toString(), categoryId: document.categoryId.toString(), month: document.month, amount: document.amount, note: document.note, source: document.source, importHash: document.importHash, createdAt: document.createdAt };
  }
}
