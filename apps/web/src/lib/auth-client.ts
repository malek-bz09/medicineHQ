import { createAuthClient } from 'better-auth/react';

// Same-origin: the web app proxies /api/* to the API (spec §3).
export const authClient = createAuthClient();
