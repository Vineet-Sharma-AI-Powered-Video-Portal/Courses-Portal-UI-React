// components/DebugTokenStorage.tsx
'use client';

import React, { useEffect } from 'react';
import { getStoredToken, getRefreshToken, getStoredUser } from '@/utils/tokenStore';

const DebugTokenStorage: React.FC = () => {
    useEffect(() => {
        console.log('=== Token Storage Debug ===');
        console.log('Access Token:', getStoredToken());
        console.log('Refresh Token:', getRefreshToken());
        console.log('User:', getStoredUser());
        
        // Check all localStorage items
        console.log('All localStorage items:');
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key) {
                const value = localStorage.getItem(key);
                console.log(`${key}: ${value}`);
            }
        }
    }, []);

    return null;
};

export default DebugTokenStorage;