'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setToken, setUser } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing authentication...');

  // useEffect(() => {
  //   const handleCallback = async () => {
  //     try {
  //       // Extract tokens from URL
  //       const accessToken = searchParams.get('access_token');
  //       const refreshToken = searchParams.get('refresh_token');
  //       const tokenType = searchParams.get('token_type');
  //       const userId = searchParams.get('user_id');

  //       if (!accessToken) {
  //         throw new Error('No access token found in URL');
  //       }

  //       // Store the access token
  //       setToken(accessToken);

  //       // Fetch user data using the token
  //       const userResponse = await fetch('http://localhost:8000/api/v1/auth/me', {
  //         method: 'GET',
  //         headers: {
  //           'Authorization': `Bearer ${accessToken}`,
  //           'Content-Type': 'application/json',
  //         },
  //       });

  //       if (!userResponse.ok) {
  //         throw new Error('Failed to fetch user data');
  //       }

  //       const userData = await userResponse.json();
  //       setUser(userData);

  //       setStatus('success');
  //       setMessage('Authentication successful! Redirecting...');

  //       // Wait for 2 seconds and redirect to home page
  //       setTimeout(() => {
  //         router.push('/');
  //       }, 2000);

  //     } catch (error) {
  //       console.error('Auth callback error:', error);
  //       setStatus('error');
  //       setMessage('Authentication failed. Please try again.');

  //       // Redirect to login page after 3 seconds on error
  //       setTimeout(() => {
  //         router.push('/auth/login');
  //       }, 3000);
  //     }
  //   };

  //   handleCallback();
  // }, [searchParams, setToken, setUser, router]);
  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Extract tokens from URL
        const accessToken = searchParams.get('access_token');
        const refreshToken = searchParams.get('refresh_token');
        const tokenType = searchParams.get('token_type');
        const userId = searchParams.get('user_id');

        if (!accessToken) {
          throw new Error('No access token found in URL');
        }

        // Store both tokens
        setToken(accessToken, refreshToken);

        // Fetch user data using the token
        const userResponse = await fetch('http://localhost:8000/api/v1/auth/me', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        });

        if (!userResponse.ok) {
          throw new Error('Failed to fetch user data');
        }

        const userData = await userResponse.json();
        setUser(userData);

        setStatus('success');
        setMessage('Authentication successful! Redirecting...');

        // Wait for 2 seconds and redirect to home page
        setTimeout(() => {
          router.push('/');
        }, 2000);

      } catch (error) {
        console.error('Auth callback error:', error);
        setStatus('error');
        setMessage('Authentication failed. Please try again.');

        // Redirect to login page after 3 seconds on error
        setTimeout(() => {
          router.push('/auth/login');
        }, 3000);
      }
    };

    handleCallback();
  }, [searchParams, setToken, setUser, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6">
        <div className="text-center">
          {status === 'loading' && (
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          )}

          {status === 'success' && (
            <div className="text-green-600">
              <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          )}

          {status === 'error' && (
            <div className="text-red-600">
              <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          )}

          <h2 className="mt-4 text-xl font-semibold text-gray-900">
            {status === 'loading' && 'Authenticating...'}
            {status === 'success' && 'Success!'}
            {status === 'error' && 'Error!'}
          </h2>

          <p className="mt-2 text-gray-600">{message}</p>
        </div>
      </div>
    </div>
  );
}