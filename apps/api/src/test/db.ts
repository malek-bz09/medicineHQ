/** True when database tests can run (see global-setup.ts). */
export const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);
