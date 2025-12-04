// services/refreshTokenService.ts
import { getRefreshToken, setStoredToken, setRefreshToken, getStoredToken, getTokenExpiryTime } from '@/utils/tokenStore';
import { showToast } from '@/component/ToastProvider';

// Helper function to get token time left
const getTokenTimeLeft = (): number => {
    const expiryTime = getTokenExpiryTime();
    if (!expiryTime) return 0;
    return Math.max(0, expiryTime - Date.now());
};

export const refreshAccessToken = async (): Promise<string | null> => {
    try {
        const refreshToken = getRefreshToken();
        
        if (!refreshToken) {
            console.log('No refresh token available');
            showToast('error', 'Session Expired', 'Please login again');
            return null;
        }

        console.log('Refreshing access token...');
        
        // Create URL encoded form data
        const formData = new URLSearchParams();
        formData.append('refresh_token', refreshToken);
        
        // Send request with x-www-form-urlencoded content type
        const response = await fetch('http://192.168.1.8:8000/api/v1/auth/refresh', {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: formData.toString()
        });

        console.log('Refresh response status:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Failed to refresh token:', errorData);
            
            // Try with JSON format if URL encoded fails
            console.log('Trying with JSON format...');
            const response2 = await fetch('http://192.168.1.8:8000/api/v1/auth/refresh', {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    refresh_token: refreshToken
                })
            });

            if (!response2.ok) {
                throw new Error('Refresh failed with both formats');
            }

            const data = await response2.json();
            return handleRefreshResponse(data);
        }

        const data = await response.json();
        return handleRefreshResponse(data);
        
    } catch (error) {
        console.error('Error refreshing token:', error);
        showToast('error', 'Refresh Failed', 'Failed to refresh token. Please login again.');
        return null;
    }
};

const handleRefreshResponse = (data: any): string | null => {
    // Handle different response formats
    const accessToken = data.access_token || data.access || data.token;
    const refreshToken = data.refresh_token || data.refresh;
    
    if (accessToken) {
        setStoredToken(accessToken);
        
        if (refreshToken) {
            setRefreshToken(refreshToken);
        }
        
        showToast('success', 'Token Refreshed', 'Your session has been extended');
        return accessToken;
    }
    
    return null;
};

export const shouldRefreshToken = (): boolean => {
    const timeLeft = getTokenTimeLeft();
    return timeLeft > 0 && timeLeft < (5 * 60 * 1000); // Less than 5 minutes
};

export const scheduleTokenRefresh = (onRefreshSuccess?: (newToken: string) => void): NodeJS.Timeout => {
    const checkAndRefresh = async () => {
        if (shouldRefreshToken()) {
            const newToken = await refreshAccessToken();
            if (newToken && onRefreshSuccess) {
                onRefreshSuccess(newToken);
            }
        }
    };
    
    // Check every minute
    return setInterval(checkAndRefresh, 60 * 1000);
};

// Export the helper function
export { getTokenTimeLeft };