'use client';

import React, { createContext, useCallback, useEffect, useState } from 'react';
import { setApiAuthToken, USE_MOCKS } from '@/services/apiClient';
import { authService, getMockStoredSession, updateMockUser } from '@/services/authService';
import { MOCK_APPROVED_TEACHER, MOCK_USERS_BY_STATUS } from '@/services/mocks/mockData';
import type { AccountStatus, Role, User } from '@/types';

export interface AuthContextValue {
  user: User | null;
  role: Role | null;
  status: AccountStatus | null;
  token: string | null;
  isInitializing: boolean;
  setSession: (user: User, token: string) => void;
  updateUser: (user: User) => void;
  refreshUser: () => Promise<User | null>;
  signOut: () => Promise<void>;
  /**
   * Available strictly in mock mode (NEXT_PUBLIC_USE_MOCKS=true) to preview every account status flow.
   */
  switchMockStatus: (targetStatus: AccountStatus, roleOverride?: 'student' | 'teacher') => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_STORAGE_KEY = 'medhq_auth_token';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  const setSession = useCallback((nextUser: User, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
    setApiAuthToken(nextToken);
    if (typeof window !== 'undefined') {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    }
  }, []);

  const updateUser = useCallback((nextUser: User) => {
    setUser(nextUser);
    if (USE_MOCKS) {
      updateMockUser(nextUser);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await authService.getMe();
    setUser(me);
    if (!me) {
      setToken(null);
      setApiAuthToken(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    }
    return me;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authService.signOut();
    } catch {
      // Still sign out locally: the user asked to leave, and a stale server
      // session expires on its own.
    } finally {
      setUser(null);
      setToken(null);
      setApiAuthToken(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    }
  }, []);

  const switchMockStatus = useCallback(
    (targetStatus: AccountStatus, roleOverride?: 'student' | 'teacher') => {
      if (!USE_MOCKS) return;
      const nextUser: User =
        targetStatus === 'approved' && roleOverride === 'teacher'
          ? { ...MOCK_APPROVED_TEACHER }
          : {
              ...MOCK_USERS_BY_STATUS[targetStatus],
              role: roleOverride ?? MOCK_USERS_BY_STATUS[targetStatus].role,
            };
      const mockToken = `mock_jwt_${nextUser.id}`;
      updateMockUser(nextUser);
      setSession(nextUser, mockToken);
    },
    [setSession]
  );

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      try {
        if (USE_MOCKS) {
          const mockSession = getMockStoredSession();
          if (mockSession.token) {
            setApiAuthToken(mockSession.token);
            if (mounted) setToken(mockSession.token);
          }
          if (mounted) setUser(mockSession.user);
        } else {
          if (typeof window !== 'undefined') {
            const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
            if (storedToken) {
              setApiAuthToken(storedToken);
              if (mounted) setToken(storedToken);
            }
          }
          const me = await authService.getMe();
          if (mounted) {
            setUser(me);
            if (!me) {
              setToken(null);
              if (typeof window !== 'undefined') {
                localStorage.removeItem(TOKEN_STORAGE_KEY);
              }
            }
          }
        }
      } catch {
        if (mounted) {
          setUser(null);
          setToken(null);
          if (typeof window !== 'undefined') {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
          }
        }
      } finally {
        if (mounted) setIsInitializing(false);
      }
    }
    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role ?? null,
        status: user?.status ?? null,
        token,
        isInitializing,
        setSession,
        updateUser,
        refreshUser,
        signOut,
        switchMockStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
