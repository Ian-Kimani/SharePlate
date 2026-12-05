import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../lib/api';

export type UserRole = 'DONOR' | 'RECIPIENT' | 'ADMIN';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
}

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: 'DONOR' | 'RECIPIENT') => Promise<void>;
  logout: () => void;
}

interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

const TOKEN_KEY = 'shareplate_access_token';
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    window.sessionStorage.getItem(TOKEN_KEY),
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    window.sessionStorage.removeItem(TOKEN_KEY);
    setAccessToken(null);
    setUser(null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!accessToken) {
      setIsLoading(false);
      setUser(null);
      return;
    }

    let active = true;
    apiRequest<AuthUser>('/v1/auth/me', undefined, accessToken)
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) logout();
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, logout]);

  const saveSession = useCallback((response: AuthResponse) => {
    window.sessionStorage.setItem(TOKEN_KEY, response.accessToken);
    setAccessToken(response.accessToken);
    setUser(response.user);
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await apiRequest<AuthResponse>('/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    saveSession(response);
  }, [saveSession]);

  const register = useCallback(async (
    name: string,
    email: string,
    password: string,
    role: 'DONOR' | 'RECIPIENT',
  ) => {
    const response = await apiRequest<AuthResponse>('/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    });
    saveSession(response);
  }, [saveSession]);

  const value = useMemo(
    () => ({ user, accessToken, isLoading, login, register, logout }),
    [user, accessToken, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
