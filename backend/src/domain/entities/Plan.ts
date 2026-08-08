export interface Plan {
  id: string;
  userId: string;
  categoryId: string;
  month: string;
  targetAmount: number;
  createdAt: Date;
  updatedAt: Date;
}
