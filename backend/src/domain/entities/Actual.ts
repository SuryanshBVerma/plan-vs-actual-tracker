export interface Actual {
  id: string;
  userId: string;
  categoryId: string;
  month: string;
  amount: number;
  note?: string;
  source: 'manual' | 'csv_import';
  importHash?: string;
  createdAt: Date;
}
