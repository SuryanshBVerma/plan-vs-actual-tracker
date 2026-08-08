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

const actualSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  categoryId: { type: Schema.Types.ObjectId, required: true, ref: 'Category' },
  month: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  note: { type: String },
  source: { type: String, enum: ['manual', 'csv_import'], required: true },
  importHash: { type: String, sparse: true },
  createdAt: { type: Date, required: true },
});
actualSchema.index({ userId: 1, categoryId: 1, month: 1 });
actualSchema.index({ userId: 1, importHash: 1 }, { unique: true, sparse: true });

export const ActualModel = model('Actual', actualSchema);
