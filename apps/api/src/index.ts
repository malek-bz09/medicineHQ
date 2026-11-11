import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { env } from './env';
import { AppError } from './errors';
import { auth, redactAuthTokens } from './lib/auth';
import { originCheck } from './middleware/origin-check';
import { session } from './middleware/session';
import { adminRoutes } from './modules/admin/routes';
import { catalogRoutes } from './modules/catalog/routes';
import { learningRoutes } from './modules/learning/routes';
import { meRoutes } from './modules/me/routes';
import { opportunitiesRoutes } from './modules/opportunities/routes';
import { qcmRoutes } from './modules/qcm/routes';
import { superRoutes } from './modules/super/routes';
import { teachingRoutes } from './modules/teaching/routes';
import { uploadsRoutes } from './modules/uploads/routes';
import type { AppEnv } from './types';

export const app = new Hono<AppEnv>();

app.use(
  '*',
  logger((line) => console.log(redactAuthTokens(line))),
);

// Better Auth must be mounted before our session middleware.
app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw));

app.use('/api/*', originCheck);
app.use('/api/*', session);

app.get('/health', (c) => c.json({ status: 'ok' }));
// Same check under /api so the browser can reach it through the web app's rewrite (issue #4).
app.get('/api/health', (c) => c.json({ status: 'ok' }));

app.route('/api/me', meRoutes);
app.route('/api/uploads', uploadsRoutes);
app.route('/api', catalogRoutes);
app.route('/api', learningRoutes);
app.route('/api', qcmRoutes);
app.route('/api', opportunitiesRoutes);
app.route('/api/teacher', teachingRoutes);
app.route('/api/admin', adminRoutes);
app.route('/api/super', superRoutes);

app.notFound((c) => c.json({ statusCode: 404, code: 'NOT_FOUND', message: 'Not found' }, 404));

app.onError((error, c) => {
  if (error instanceof AppError) {
    return c.json(
      {
        statusCode: error.statusCode,
        code: error.code,
        message: error.message,
        ...(error.details === undefined ? {} : { details: error.details }),
      },
      error.statusCode,
    );
  }

  console.error(error);
  return c.json({ statusCode: 500, code: 'INTERNAL_ERROR', message: 'Internal server error' }, 500);
});

if (env.NODE_ENV !== 'test') {
  serve({ fetch: app.fetch, port: env.PORT }, (info) => {
    console.log(`API listening on http://localhost:${info.port}`);
  });
}
