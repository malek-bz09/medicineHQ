import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { AppError } from './errors';
import { app } from './index';
import { validate } from './lib/validate';

// Mount test-only routes on a sub-app that shares the real onError handler.
const probe = new Hono();
probe.get('/throws', () => {
  throw new AppError('NOT_FOUND', 404, 'Course not found');
});
probe.get('/crashes', () => {
  throw new Error('boom');
});
probe.post('/validated', validate('json', z.object({ title: z.string().min(1) })), (c) =>
  c.json({ ok: true }),
);
app.route('/__probe', probe);

describe('error contract', () => {
  it('serialises AppError as { statusCode, code, message }', async () => {
    const response = await app.request('/__probe/throws');
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Course not found',
    });
  });

  it('hides unexpected errors behind INTERNAL_ERROR', async () => {
    const response = await app.request('/__probe/crashes');
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body).toEqual({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    });
  });

  it('reports invalid bodies as VALIDATION with field details', async () => {
    const response = await app.request('/__probe/validated', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: '' }),
    });
    expect(response.status).toBe(400);
    const body = (await response.json()) as { details: { fieldErrors: Record<string, unknown> } };
    expect(body).toMatchObject({ statusCode: 400, code: 'VALIDATION' });
    expect(body.details.fieldErrors.title).toBeDefined();
  });

  it('answers unknown routes with NOT_FOUND', async () => {
    const response = await app.request('/api/does-not-exist');
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({ code: 'NOT_FOUND' });
  });
});
