import { describe, expect, it } from 'vitest';
import { paginatedSchema, paginationQuerySchema } from './common';

describe('common contracts', () => {
  it('defaults pagination', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
  });

  it('builds a paginated schema', () => {
    const schema = paginatedSchema(paginationQuerySchema);
    expect(schema.parse({ items: [], total: 0, page: 1, pageSize: 20 })).toBeTruthy();
  });
});
