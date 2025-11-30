/* eslint-disable @next/next/no-img-element */
'use client';
import { useRouter } from 'next/navigation';
import React, { useContext, useState } from 'react';
import { Checkbox } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import { Password } from 'primereact/password';
import { LayoutContext } from '../../../layout/context/layoutcontext';
import { InputText } from 'primereact/inputtext';
import { classNames } from 'primereact/utils';
import { useAuth } from '@/context/AuthContext';
import { Toast } from 'primereact/toast';
import { useRef } from 'react';
import { Console } from 'console';

const LoginPage = () => {
    const [password, setPassword] = useState('');
    const [email, setEmail] = useState('');
    const [checked, setChecked] = useState(false);
    const [loading, setLoading] = useState(false);
    const { layoutConfig } = useContext(LayoutContext);
    const { setToken, setUser } = useAuth();
    const toast = useRef<Toast>(null);
    const router = useRouter();

    const containerClassName = classNames('surface-ground flex align-items-center justify-content-center min-h-screen min-w-screen overflow-hidden', { 
        'p-input-filled': layoutConfig.inputStyle === 'filled' 
    });

    const getGoogleLoginUrl = () => {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://192.168.1.8:8000';
        return `${baseUrl}/api/v1/auth/google/login`;
    };

    const handleLocalLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!email || !password) {
            toast.current?.show({
                severity: 'error',
                summary: 'Error',
                detail: 'Please enter both email and password',
                life: 3000,
            });
            return;
        }

        setLoading(true);

        try {
            const response = await fetch('http://192.168.1.8:8000/api/v1/auth/hybrid/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: email,
                    password: password,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || 'Login failed');
            }
            console.log(data.user);
            // Store the access token
            console.log(data.access_token);
            setToken(data.access_token);
            setUser(data.user);

            toast.current?.show({
                severity: 'success',
                summary: 'Success',
                detail: 'Login successful!',
                life: 3000,
            });

            // Redirect to home page after successful login
            setTimeout(() => {
                router.push('/');
            }, 1000);

        } catch (error) {
            console.error('Login error:', error);
            toast.current?.show({
                severity: 'error',
                summary: 'Error',
                detail: error instanceof Error ? error.message : 'Login failed. Please try again.',
                life: 3000,
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={containerClassName}>
            <Toast ref={toast} />
            <div className="flex flex-column align-items-center justify-content-center">
                <img 
                    src={`/layout/images/logo-${layoutConfig.colorScheme === 'light' ? 'dark' : 'white'}.svg`} 
                    alt="Courses Portal logo" 
                    className="mb-5 w-6rem flex-shrink-0" 
                />
                <div
                    style={{
                        borderRadius: '56px',
                        padding: '0.3rem',
                        background: 'linear-gradient(180deg, var(--primary-color) 10%, rgba(33, 150, 243, 0) 30%)'
                    }}
                >
                    <div className="w-full surface-card py-8 px-5 sm:px-8" style={{ borderRadius: '53px' }}>
                        <div className="text-center mb-5">
                            <img src="/demo/images/login/avatar.png" alt="Image" height="50" className="mb-3" />
                            <div className="text-900 text-3xl font-medium mb-3">Welcome!</div>
                            <span className="text-600 font-medium">Sign in to continue</span>
                        </div>

                        {/* Local Login Form */}
                        <form onSubmit={handleLocalLogin}>
                            <label htmlFor="email" className="block text-900 text-xl font-medium mb-2">
                                Email
                            </label>
                            <InputText 
                                id="email" 
                                type="email" 
                                placeholder="Email address" 
                                className="w-full md:w-30rem mb-5" 
                                style={{ padding: '1rem' }} 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />

                            <label htmlFor="password" className="block text-900 font-medium text-xl mb-2">
                                Password
                            </label>
                            <Password 
                                inputId="password" 
                                value={password} 
                                onChange={(e) => setPassword(e.target.value)} 
                                placeholder="Password" 
                                toggleMask 
                                className="w-full mb-5" 
                                inputClassName="w-full p-3 md:w-30rem"
                                feedback={false}
                                required
                            />

                            <div className="flex align-items-center justify-content-between mb-5 gap-5">
                                <div className="flex align-items-center">
                                    <Checkbox 
                                        inputId="rememberme" 
                                        checked={checked} 
                                        onChange={(e) => setChecked(e.checked ?? false)} 
                                        className="mr-2"
                                    />
                                    <label htmlFor="rememberme">Remember me</label>
                                </div>
                                <a className="font-medium no-underline ml-2 text-right cursor-pointer" style={{ color: 'var(--primary-color)' }}>
                                    Forgot password?
                                </a>
                            </div>
                            
                            <Button 
                                label="Sign In" 
                                className="w-full p-3 text-xl" 
                                type="submit"
                                loading={loading}
                            />
                        </form>

                        {/* Divider */}
                        <div className="flex align-items-center justify-content-center my-4">
                            <div className="border-top-1 surface-border flex-grow-1"></div>
                            <span className="text-600 px-3">or</span>
                            <div className="border-top-1 surface-border flex-grow-1"></div>
                        </div>

                        {/* Social Login */}
                        <div className="text-center">
                            <p className="text-600 mb-4">Continue with social account</p>
                            
                            <a 
                                href={getGoogleLoginUrl()}
                                className="no-underline"
                            >
                                <Button 
                                    label="Continue with Google" 
                                    icon="pi pi-google" 
                                    className="w-full p-3 text-xl mb-3 p-button-outlined"
                                    type="button"
                                />
                            </a>
                            
                            {/* You can add more social login buttons here */}
                            {/* <Button 
                                label="Continue with GitHub" 
                                icon="pi pi-github" 
                                className="w-full p-3 text-xl p-button-outlined"
                                type="button"
                            /> */}
                        </div>

                        {/* Sign up link */}
                        <div className="text-center mt-4">
                            <span className="text-600">Don't have an account? </span>
                            <a className="font-medium no-underline cursor-pointer" style={{ color: 'var(--primary-color)' }}>
                                Sign up
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;