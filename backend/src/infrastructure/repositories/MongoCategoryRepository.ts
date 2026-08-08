import { Model, Types } from 'mongoose';
import { CategoryRepository } from '../../application/category-plan-ports';
import { Category } from '../../domain/entities/Category';

export class MongoCategoryRepository implements CategoryRepository {
  constructor(private readonly model: Model<any>) {}

  async create(userId: string, name: string): Promise<Category> {
    try {
      const document = await this.model.create({ userId, name, createdAt: new Date() });
      return this.toCategory(document.toObject());
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw Object.assign(new Error('Category already exists'), { code: 'DUPLICATE' });
      throw error;
    }
  }

  async listByUser(userId: string) {
    const documents = await this.model.find({ userId }).sort({ name: 1 }).lean();
    return documents.map((document) => this.toCategory(document));
  }

  async findOwned(userId: string, categoryId: string) {
    if (!Types.ObjectId.isValid(categoryId)) return null;
    const document = await this.model.findOne({ _id: categoryId, userId }).lean();
    return document ? this.toCategory(document) : null;
  }

  private toCategory(document: any): Category {
    return { id: document._id.toString(), userId: document.userId.toString(), name: document.name, createdAt: document.createdAt };
  }
}
