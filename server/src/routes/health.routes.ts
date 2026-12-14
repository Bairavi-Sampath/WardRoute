import { Router } from 'express';
import mongoose from 'mongoose';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const dbStatus = readyState === 1 ? 'connected' : 'disconnected';

  res.status(readyState === 1 ? 200 : 503).json({
    status: readyState === 1 ? 'ok' : 'degraded',
    service: 'wardroute-server',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});
