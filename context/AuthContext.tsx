// context/AuthContext.tsx
'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getStoredToken, setStoredToken, getStoredUser, setStoredUser, setRefreshToken, getRefreshToken, clearAllTokens } from '@/utils/tokenStore';
import { scheduleTokenRefresh } from '@/services/refreshTokenService';
import { User } from '@/types/user';

type AuthContextValue = {
    token: string | null;
    refreshToken: string | null;
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    setToken: (token: string | null, refreshToken?: string | null) => void;
    setUser: (user: User | null) => void;
    logout: () => void;
    refreshTokenFunction: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type AuthProviderProps = {
    children: React.ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
    const [token, setTokenState] = useState<string | null>(null);
    const [refreshToken, setRefreshTokenState] = useState<string | null>(null);
    const [user, setUserState] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const fetchUserData = async (authToken: string) => {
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
                setUserState(userData);
            } else {
                console.error('Failed to fetch user data');
                setUserState(null);
                setTokenState(null);
                setRefreshTokenState(null);
                clearAllTokens();
            }
        } catch (error) {
            console.error('Error fetching user data:', error);
            setUserState(null);
            setTokenState(null);
            setRefreshTokenState(null);
            clearAllTokens();
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const initializeAuth = async () => {
            const storedToken = getStoredToken();
            const storedRefreshToken = getRefreshToken();
            const storedUser = getStoredUser();
            
            if (storedUser) {
                setUserState(storedUser);
            }

            if (storedToken) {
                setTokenState(storedToken);
                if (storedRefreshToken) {
                    setRefreshTokenState(storedRefreshToken);
                }
                await fetchUserData(storedToken);
            } else {
                setIsLoading(false);
            }
        };

        initializeAuth();
    }, []);

    useEffect(() => {
        if (token) {
            const intervalId = scheduleTokenRefresh((newToken) => {
                setTokenState(newToken);
            });

            return () => {
                clearInterval(intervalId);
            };
        }
    }, [token]);

    const setToken = (newToken: string | null, newRefreshToken?: string | null) => {
        setTokenState(newToken);
        setStoredToken(newToken);
        
        if (newRefreshToken !== undefined) {
            setRefreshTokenState(newRefreshToken);
            setRefreshToken(newRefreshToken);
        }
        
        if (!newToken) {
            setUserState(null);
        }
    };

    const setUser = (value: User | null) => {
        setUserState(value);
        setStoredUser(value);
    };

    const logout = () => {
        setTokenState(null);
        setRefreshTokenState(null);
        setUserState(null);
        clearAllTokens();
    };

    const refreshTokenFunction = async (): Promise<string | null> => {
        const { refreshAccessToken } = await import('@/services/refreshTokenService');
        return await refreshAccessToken();
    };

    const value = useMemo<AuthContextValue>(
        () => ({
            token,
            refreshToken,
            user,
            isAuthenticated: Boolean(token && user),
            isLoading,
            setToken,
            setUser,
            logout,
            refreshTokenFunction,
        }),
        [token, refreshToken, user, isLoading]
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