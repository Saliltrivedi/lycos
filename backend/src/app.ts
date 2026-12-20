import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import hpp from 'hpp';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { httpLogStream } from './config/logger';
import { swaggerSpec } from './docs/swagger';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { globalLimiter } from './middlewares/rateLimit';
import apiRoutes from './routes';

export function createApp() {
  const app = express();

  // Behind Nginx / Render / Vercel rewrites: trust the first proxy so req.ip and rate limits are correct.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }, // uploaded images are embedded by the frontend
      contentSecurityPolicy: {
        useDefaults: true,
        directives: { 'img-src': ["'self'", 'data:', 'https:'], 'script-src': ["'self'", "'unsafe-inline'"] }, // swagger-ui
      },
    }),
  );
  app.use(
    cors({
      origin: (origin, cb) => (!origin || env.frontendOrigins.includes(origin) ? cb(null, true) : cb(new Error('Not allowed by CORS'))),
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(hpp());
  app.use(morgan(env.isProd ? 'combined' : 'dev', { stream: httpLogStream }));

  // Uploaded files: long-lived immutable caching (file names are random and never reused).
  app.use(
    '/uploads',
    express.static(env.uploadDir, {
      immutable: true,
      maxAge: '365d',
      index: false,
      dotfiles: 'deny',
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    }),
  );

  app.get('/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'Lycos API Docs' }));
  app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));

  app.use('/api/v1', globalLimiter, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
