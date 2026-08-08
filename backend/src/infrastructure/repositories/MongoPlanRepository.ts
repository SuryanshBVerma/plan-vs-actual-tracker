import { Model, Types } from 'mongoose';
import { PlanRepository } from '../../application/category-plan-ports';
import { Plan } from '../../domain/entities/Plan';

export class MongoPlanRepository implements PlanRepository {
  constructor(private readonly model: Model<any>) {}

  async create(input: Omit<Plan, 'id' | 'createdAt' | 'updatedAt'>) {
    try {
      const now = new Date();
      const document = await this.model.create({ ...input, createdAt: now, updatedAt: now });
      return this.toPlan(document.toObject());
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw Object.assign(new Error('Plan already exists for this category and month'), { code: 'DUPLICATE' });
      throw error;
    }
  }

  async listByUser(userId: string, month?: string) {
    const filter = month ? { userId, month } : { userId };
    const documents = await this.model.find(filter).sort({ month: 1 }).lean();
    return documents.map((document) => this.toPlan(document));
  }

  async findOwned(userId: string, planId: string) {
    if (!Types.ObjectId.isValid(planId)) return null;
    const document = await this.model.findOne({ _id: planId, userId }).lean();
    return document ? this.toPlan(document) : null;
  }

  async update(userId: string, planId: string, month: string, targetAmount: number) {
    if (!Types.ObjectId.isValid(planId)) return null;
    const document = await this.model.findOneAndUpdate({ _id: planId, userId }, { month, targetAmount, updatedAt: new Date() }, { new: true }).lean();
    return document ? this.toPlan(document) : null;
  }

  private toPlan(document: any): Plan {
    return { id: document._id.toString(), userId: document.userId.toString(), categoryId: document.categoryId.toString(), month: document.month, targetAmount: document.targetAmount, createdAt: document.createdAt, updatedAt: document.updatedAt };
  }
}
