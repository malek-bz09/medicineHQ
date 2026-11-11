import { describe, expect, it } from 'vitest';
import {
  createOpportunitySchema,
  myOpportunityListSchema,
  myOpportunitySchema,
  opportunityFixtures,
  opportunityLabelListSchema,
  opportunityListSchema,
  updateOpportunitySchema,
} from './opportunities';

const labelId = opportunityFixtures.labels[0]!.id;

describe('opportunity contracts', () => {
  it('fixtures match their schemas', () => {
    expect(opportunityLabelListSchema.parse(opportunityFixtures.labels)).toEqual(
      opportunityFixtures.labels,
    );
    expect(opportunityListSchema.parse(opportunityFixtures.list)).toEqual(opportunityFixtures.list);
    expect(myOpportunityListSchema.parse(opportunityFixtures.myOpportunities)).toEqual(
      opportunityFixtures.myOpportunities,
    );
    expect(myOpportunitySchema.parse(opportunityFixtures.created)).toEqual(
      opportunityFixtures.created,
    );
  });

  it('trims and enforces title and description lengths', () => {
    expect(
      createOpportunitySchema.parse({
        title: '  Stage  ',
        description: '  Une description.  ',
        labelId,
      }),
    ).toEqual({ title: 'Stage', description: 'Une description.', labelId });
    expect(
      createOpportunitySchema.safeParse({ title: '  ab  ', description: '0123456789', labelId })
        .success,
    ).toBe(false);
    expect(
      createOpportunitySchema.safeParse({ title: 'abc', description: ' 012345678 ', labelId })
        .success,
    ).toBe(false);
    expect(
      createOpportunitySchema.safeParse({
        title: 'x'.repeat(151),
        description: '0123456789',
        labelId,
      }).success,
    ).toBe(false);
  });

  it('requires at least one field on update', () => {
    expect(updateOpportunitySchema.safeParse({}).success).toBe(false);
    expect(updateOpportunitySchema.parse({ title: 'Nouveau titre' })).toEqual({
      title: 'Nouveau titre',
    });
  });
});
