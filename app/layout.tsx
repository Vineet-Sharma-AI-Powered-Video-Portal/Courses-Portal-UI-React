// app/layout.tsx
'use client';
import { LayoutProvider } from '../layout/context/layoutcontext';
import { PrimeReactProvider } from 'primereact/api';
import 'primereact/resources/primereact.css';
import 'primeflex/primeflex.css';
import 'primeicons/primeicons.css';
import '../styles/layout/layout.scss';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/component/ToastProvider';

interface RootLayoutProps {
    children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <link id="theme-css" href={`/themes/lara-light-indigo/theme.css`} rel="stylesheet"></link>
            </head>
            <body>
                <PrimeReactProvider>
                    <AuthProvider>
                        <ToastProvider>
                            <LayoutProvider>{children}</LayoutProvider>
                        </ToastProvider>
                    </AuthProvider>
                </PrimeReactProvider>
            </body>
        </html>
    );
}