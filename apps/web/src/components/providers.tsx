'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Direction from '@radix-ui/react-direction';
import { useState, type ReactNode } from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { AuthModalProvider } from '@/context/AuthModalContext';

export function Providers({ children, dir }: { children: ReactNode; dir: 'ltr' | 'rtl' }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <Direction.DirectionProvider dir={dir}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AuthModalProvider>{children}</AuthModalProvider>
        </AuthProvider>
      </QueryClientProvider>
    </Direction.DirectionProvider>
  );
}
