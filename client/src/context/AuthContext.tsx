import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from '../api/auth';
import { onAuthFailure, tokenStorage } from '../api/client';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  completeOAuthLogin: (accessToken: string, refreshToken: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(tokenStorage.getAccessToken() || tokenStorage.getRefreshToken()),
  );

  const loadUser = useCallback(async () => {
    try {
      const profile = await authApi.getMe();
      setUser(profile);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tokenStorage.getAccessToken() || tokenStorage.getRefreshToken()) {
      void loadUser();
    } else {
      setIsLoading(false);
    }
  }, [loadUser]);

  useEffect(() => {
    return onAuthFailure(() => {
      setUser(null);
    });
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login({ email, password });
      tokenStorage.setTokens(res.accessToken, res.refreshToken);
      await loadUser();
    },
    [loadUser],
  );

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      const res = await authApi.register({ username, email, password });
      tokenStorage.setTokens(res.accessToken, res.refreshToken);
      await loadUser();
    },
    [loadUser],
  );

  const completeOAuthLogin = useCallback(
    async (accessToken: string, refreshToken: string) => {
      setIsLoading(true);
      tokenStorage.setTokens(accessToken, refreshToken);
      await loadUser();
    },
    [loadUser],
  );

  const logout = useCallback(async () => {
    try {
      if (tokenStorage.getAccessToken()) {
        await authApi.logout();
      }
    } catch {
      // Ignore network/token errors during logout
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
      completeOAuthLogin,
      refreshUser: loadUser,
    }),
    [user, isLoading, login, register, logout, completeOAuthLogin, loadUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
