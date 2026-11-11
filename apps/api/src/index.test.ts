import { describe, expect, it } from 'vitest';
import { app } from './index';

describe('api skeleton', () => {
  it('answers the health check', async () => {
    const response = await app.request('/health');
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: 'ok' });
  });
});

describe('health through the web rewrite', () => {
  it('answers /api/health for the browser (issue #4)', async () => {
    const response = await app.request('/api/health');
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: 'ok' });
  });
});
