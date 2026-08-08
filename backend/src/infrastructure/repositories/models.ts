import { model, Schema } from 'mongoose';

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, index: true },
  passwordHash: { type: String, required: true },
  createdAt: { type: Date, required: true },
});

export const UserModel = model('User', userSchema);

const categorySchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  name: { type: String, required: true },
  createdAt: { type: Date, required: true },
});
categorySchema.index({ userId: 1, name: 1 }, { unique: true });

const planSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  categoryId: { type: Schema.Types.ObjectId, required: true, ref: 'Category' },
  month: { type: String, required: true },
  targetAmount: { type: Number, required: true, min: 0 },
  createdAt: { type: Date, required: true },
  updatedAt: { type: Date, required: true },
});
planSchema.index({ userId: 1, categoryId: 1, month: 1 }, { unique: true });

export const CategoryModel = model('Category', categorySchema);
export const PlanModel = model('Plan', planSchema);
