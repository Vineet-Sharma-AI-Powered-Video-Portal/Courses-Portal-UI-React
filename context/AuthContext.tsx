'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getStoredToken, setStoredToken, getStoredUser, setStoredUser } from '@/utils/tokenStore';
import { User } from '@/types/user';

type AuthContextValue = {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setToken: (token: string | null) => void;
  setUser: (user: User | null) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type AuthProviderProps = {
  children: React.ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [token, setTokenState] = useState<string | null>(null);
  const [user, setUserState] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch user data when token changes
  const fetchUserData = async (authToken: string) => {
    console.log(`fetchUserData`);
    try {
      setIsLoading(true);
      const response = await fetch('http://localhost:8000/api/v1/auth/me', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const userData = await response.json();
        console.log(userData);
        setUserState(userData);
      } else {
        console.error('Failed to fetch user data');
        setUserState(null);
        setTokenState(null);
        setStoredToken(null);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      setUserState(null);
      setTokenState(null);
      setStoredToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = getStoredToken();
      const storedUser = getStoredUser();
      if(storedUser)
        setUserState(storedUser);

      if (storedToken) {
        setTokenState(storedToken);
        await fetchUserData(storedToken);
      } else {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const setToken = (value: string | null) => {
    setTokenState(value);
    setStoredToken(value);
    if (!value) {
      //setUserState(null);
    }
  };

  const setUser = (value: User | null) => {
    setUserState(value);
    setStoredUser(value);
  };

  const logout = () => {
    setTokenState(null);
    setUserState(null);
    setStoredToken(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isLoading,
      setToken,
      setUser,
      logout,
    }),
    [token, user, isLoading]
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