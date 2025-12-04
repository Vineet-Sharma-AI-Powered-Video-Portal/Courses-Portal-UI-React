// hooks/useAuthFetch.ts
import { useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { showToast } from '@/component/ToastProvider';

export const useAuthFetch = () => {
    const { token, refreshTokenFunction } = useAuth();
    const [isLoading, setIsLoading] = useState(false);

    const authFetch = useCallback(async (
        url: string,
        options: RequestInit = {}
    ): Promise<Response> => {
        setIsLoading(true);
        
        let currentToken = token;
        
        const makeRequest = async (authToken: string | null) => {
            const headers = {
                'Content-Type': 'application/json',
                ...(authToken && { 'Authorization': `Bearer ${authToken}` }),
                ...options.headers,
            };

            return fetch(url, {
                ...options,
                headers,
            });
        };

        try {
            let response = await makeRequest(currentToken);

            // If token is expired, try to refresh it and retry
            if (response.status === 401) {
                console.log('Token expired, attempting refresh...');
                const newToken = await refreshTokenFunction();
                
                if (newToken) {
                    // Retry with new token
                    response = await makeRequest(newToken);
                } else {
                    showToast('error', 'Session Expired', 'Please login again');
                    throw new Error('Authentication failed');
                }
            }

            return response;
        } catch (error) {
            console.error('Auth fetch error:', error);
            throw error;
        } finally {
            setIsLoading(false);
        }
    }, [token, refreshTokenFunction]);

    return { authFetch, isLoading };
};