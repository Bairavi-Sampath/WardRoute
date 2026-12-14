import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { registerAuthInterceptors } from '@/lib/api-client';
import type { AuthUser, LoginCredentials } from '@/types/auth';
import { AuthContext, type AuthContextValue } from './authContextInstance';
import { authService } from './authService';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const restoreSession = useCallback(async () => {
    setIsInitializing(true);
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
    } finally {
      setIsInitializing(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    registerAuthInterceptors({
      onSessionExpired: () => {
        setUser(null);
        queryClient.clear();
        navigate('/session-expired', { replace: true });
      },
      onUnauthorized: () => {
        navigate('/unauthorized', { replace: true });
      },
    });
  }, [navigate, queryClient]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const loggedInUser = await authService.login(credentials);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      queryClient.clear();
      navigate('/login', { replace: true });
    }
  }, [navigate, queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      login,
      logout,
      refreshSession: restoreSession,
    }),
    [user, isInitializing, login, logout, restoreSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
