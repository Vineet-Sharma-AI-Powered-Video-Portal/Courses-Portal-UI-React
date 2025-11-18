'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getStoredToken, setStoredToken } from '@/utils/tokenStore';

type AuthContextValue = {
  token: string | null;
  isAuthenticated: boolean;
  setToken: (token: string | null) => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type AuthProviderProps = {
  children: React.ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [token, setTokenState] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredToken();
    setTokenState(stored);
    setStoredToken(stored);
  }, []);

  const setToken = (value: string | null) => {
    setTokenState(value);
    setStoredToken(value);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      isAuthenticated: Boolean(token),
      setToken,
    }),
    [token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

