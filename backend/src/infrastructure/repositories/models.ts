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
actualSchema.index(
  { userId: 1, importHash: 1 },
  { unique: true, partialFilterExpression: { importHash: { $exists: true } } },
);

export const ActualModel = model('Actual', actualSchema);

const lockedPeriodSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  month: { type: String, required: true },
  lockedAt: { type: Date, required: true },
  lockedBy: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
});
lockedPeriodSchema.index({ userId: 1, month: 1 }, { unique: true });

const auditLogSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  action: { type: String, enum: ['period_locked', 'period_unlocked'], required: true },
  targetMonth: { type: String, required: true },
  actorId: { type: Schema.Types.ObjectId, required: true },
  timestamp: { type: Date, required: true },
});
auditLogSchema.index({ userId: 1, timestamp: -1 });

export const LockedPeriodModel = model('LockedPeriod', lockedPeriodSchema);
export const AuditLogModel = model('AuditLog', auditLogSchema);
