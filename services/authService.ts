// services/authService.ts
import { getStoredToken, setStoredToken, setRefreshToken } from '@/utils/tokenStore';
import { refreshAccessToken } from './refreshTokenService';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://192.168.1.8:8000';

export interface LoginCredentials {
    username: string;
    password: string;
}

export interface LoginResponse {
    access_token: string;
    refresh_token?: string;
    token_type: string;
    user: any;
}

export const authService = {
    async login(credentials: LoginCredentials): Promise<LoginResponse> {
        const response = await fetch(`${API_BASE_URL}/api/v1/auth/hybrid/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(credentials),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Login failed');
        }

        const data = await response.json();
        
        // Store tokens
        setStoredToken(data.access_token);
        if (data.refresh_token) {
            setRefreshToken(data.refresh_token);
        }
        
        return data;
    },

    async logout(): Promise<void> {
        const token = getStoredToken();
        
        try {
            await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });
        } catch (error) {
            console.error('Logout API error:', error);
        } finally {
            // Always clear local tokens
            setStoredToken(null);
            setRefreshToken(null);
        }
    },

    async refreshToken(): Promise<string | null> {
        return await refreshAccessToken();
    },

    async getCurrentUser() {
        const token = getStoredToken();
        
        if (!token) {
            throw new Error('No token available');
        }

        const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            throw new Error('Failed to fetch user data');
        }

        return await response.json();
    }
};