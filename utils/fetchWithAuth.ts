// utils/fetchWithAuth.ts
import { getStoredToken } from './tokenStore';
import { refreshAccessToken } from '@/services/refreshTokenService';
import { showToast } from '@/component/ToastProvider';

export const fetchWithAuth = async (
    url: string,
    options: RequestInit = {}
): Promise<Response> => {
    let token = getStoredToken();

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
        let response = await makeRequest(token);

        // If token is expired, try to refresh it and retry
        if (response.status === 401) {
            console.log('Token expired, attempting refresh...');
            const newToken = await refreshAccessToken();
            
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
        console.error('Fetch with auth error:', error);
        throw error;
    }
};