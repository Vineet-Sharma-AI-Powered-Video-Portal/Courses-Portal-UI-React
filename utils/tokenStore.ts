// utils/tokenStore.ts
const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_KEY = 'user_data';
const TOKEN_EXPIRY_KEY = 'token_expiry';

export const getStoredToken = (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(ACCESS_TOKEN_KEY);
};

export const setStoredToken = (token: string | null): void => {
    if (typeof window === 'undefined') return;
    
    if (token) {
        localStorage.setItem(ACCESS_TOKEN_KEY, token);
        // Set expiry time (15 minutes from now)
        const expiryTime = Date.now() + (15 * 60 * 1000);
        localStorage.setItem(TOKEN_EXPIRY_KEY, expiryTime.toString());
    } else {
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        localStorage.removeItem(TOKEN_EXPIRY_KEY);
    }
};

export const getRefreshToken = (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(REFRESH_TOKEN_KEY);
};

export const setRefreshToken = (token: string | null): void => {
    if (typeof window === 'undefined') return;
    
    if (token) {
        localStorage.setItem(REFRESH_TOKEN_KEY, token);
    } else {
        localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
};

export const getStoredUser = () => {
    if (typeof window === 'undefined') return null;
    const userData = localStorage.getItem(USER_KEY);
    return userData ? JSON.parse(userData) : null;
};

export const setStoredUser = (user: any): void => {
    if (typeof window === 'undefined') return;
    
    if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
        localStorage.removeItem(USER_KEY);
    }
};

export const clearAllTokens = (): void => {
    if (typeof window === 'undefined') return;
    
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_EXPIRY_KEY);
};

export const getTokenExpiryTime = (): number | null => {
    if (typeof window === 'undefined') return null;
    const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
    return expiry ? parseInt(expiry) : null;
};

export const isTokenExpired = (): boolean => {
    const expiryTime = getTokenExpiryTime();
    if (!expiryTime) return true;
    return Date.now() >= expiryTime;
};

export const getTokenTimeLeft = (): number => {
    const expiryTime = getTokenExpiryTime();
    if (!expiryTime) return 0;
    return Math.max(0, expiryTime - Date.now());
};