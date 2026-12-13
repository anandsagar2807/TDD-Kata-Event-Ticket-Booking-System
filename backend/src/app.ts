import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import type { Store } from './data/store';
import { errorHandler, notFoundHandler } from './lib/errors';
import { authRoutes } from './routes/auth.routes';
import { bookingRoutes } from './routes/booking.routes';
import { eventRoutes } from './routes/event.routes';

export const createApp = (store: Store): Express => {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      storage: store.kind === 'memory' ? 'in-memory' : 'supabase-postgres',
    });
  });

  app.use('/api/auth', authRoutes(store));
  app.use('/api/events', eventRoutes(store));
  app.use('/api/bookings', bookingRoutes(store));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
