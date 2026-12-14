import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Router } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { verifyCsrf } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { UPLOADS_DIR } from './middleware/upload.js';
import { adminRouter } from './routes/admin.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { issuesRouter } from './routes/issues.routes.js';
import { navigationRouter } from './routes/navigation.routes.js';

export function createApp(extraRouter?: Router) {
  const app = express();

  const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim());

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
      credentials: true,
    }),
  );

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());
  app.use(verifyCsrf);

  // Public Health, Navigation & Auth Routes
  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1', navigationRouter);

  // Authenticated Role Routes
  app.use('/api/v1/issues', issuesRouter);
  app.use('/api/v1/admin', adminRouter);

  // Safe uploaded image serving
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      dotfiles: 'deny',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  if (extraRouter) {
    app.use('/api/v1', extraRouter);
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
