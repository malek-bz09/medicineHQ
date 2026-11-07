import { describe, expect, it } from 'vitest';
import { app } from './index';

describe('api skeleton', () => {
  it('answers the health check', async () => {
    const response = await app.request('/health');
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: 'ok' });
  });
});
