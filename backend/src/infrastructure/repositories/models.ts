import { model, Schema } from 'mongoose';

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, index: true },
  passwordHash: { type: String, required: true },
  createdAt: { type: Date, required: true },
});

export const UserModel = model('User', userSchema);
