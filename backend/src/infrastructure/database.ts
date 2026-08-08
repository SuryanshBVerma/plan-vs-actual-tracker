import mongoose from 'mongoose';
import { ActualModel } from './repositories/models';

export const connectDatabase = async (uri: string) => {
  await mongoose.connect(uri);
  await ActualModel.syncIndexes();
};
