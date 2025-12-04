// components/TestRefreshEndpoint.tsx
'use client';

import React, { useState } from 'react';
import { getRefreshToken } from '@/utils/tokenStore';

const TestRefreshEndpoint: React.FC = () => {
    const [result, setResult] = useState<string>('');
    const [isTesting, setIsTesting] = useState(false);

    const testEndpoint = async () => {
        setIsTesting(true);
        setResult('Testing...');
        
        try {
            const refreshToken = getRefreshToken();
            
            if (!refreshToken) {
                setResult('No refresh token found in localStorage');
                setIsTesting(false);
                return;
            }

            setResult(`Refresh token found: ${refreshToken.substring(0, 50)}...\n\n`);
            
            // Test with x-www-form-urlencoded
            const formData = new URLSearchParams();
            formData.append('refresh_token', refreshToken);
            
            const response = await fetch('http://192.168.1.8:8000/api/v1/auth/refresh', {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: formData.toString()
            });
            
            const data = await response.json();
            
            setResult(prev => prev + `Response (${response.status}):\n${JSON.stringify(data, null, 2)}`);
            
        } catch (error) {
            setResult(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setIsTesting(false);
        }
    };

    return (
        <div style={{
            position: 'fixed',
            bottom: '10px',
            left: '10px',
            backgroundColor: 'white',
            border: '1px solid #ccc',
            padding: '10px',
            borderRadius: '5px',
            zIndex: 10000,
            maxWidth: '500px',
            maxHeight: '300px',
            overflow: 'auto'
        }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '14px' }}>Test Refresh Endpoint</h4>
            <button 
                onClick={testEndpoint}
                disabled={isTesting}
                style={{
                    padding: '5px 10px',
                    backgroundColor: isTesting ? '#ccc' : '#007bff',
                    color: 'white',
                    border: 'none',
                    borderRadius: '3px',
                    cursor: isTesting ? 'not-allowed' : 'pointer',
                    marginBottom: '10px'
                }}
            >
                {isTesting ? 'Testing...' : 'Test Endpoint'}
            </button>
            <pre style={{ 
                fontSize: '10px', 
                whiteSpace: 'pre-wrap',
                backgroundColor: '#f5f5f5',
                padding: '5px',
                borderRadius: '3px'
            }}>
                {result}
            </pre>
        </div>
    );
};

export default TestRefreshEndpoint;