import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function bootstrap() {
  await connectDatabase(env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(
      `WardRoute backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`,
    );
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start WardRoute backend:', err);
  process.exit(1);
});
