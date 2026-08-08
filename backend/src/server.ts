import 'dotenv/config';
import { createApp } from './app';
import { connectDatabase } from './infrastructure/database';

const port = Number(process.env.PORT ?? 4000);
const app = createApp();

const start = async () => {
  if (process.env.MONGO_URI) {
    await connectDatabase(process.env.MONGO_URI);
  }

  app.listen(port, () => {
    console.log(`Backend listening on port ${port}`);
  });
};

start().catch((error) => {
  console.error('Backend failed to start', error);
  process.exit(1);
});
