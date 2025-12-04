// components/ToastProvider.tsx
'use client';

import React, { createContext, useContext, useRef, ReactNode } from 'react';
import { Toast } from 'primereact/toast';

type ToastSeverity = 'success' | 'info' | 'warn' | 'error';

interface ToastContextType {
    showToast: (severity: ToastSeverity, summary: string, detail: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = (): ToastContextType => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within ToastProvider');
    }
    return context;
};

export const showToast = (severity: ToastSeverity, summary: string, detail: string): void => {
    const event = new CustomEvent('show-toast', {
        detail: { severity, summary, detail }
    });
    window.dispatchEvent(event);
};

interface ToastProviderProps {
    children: ReactNode;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({ children }) => {
    const toastRef = useRef<Toast>(null);

    React.useEffect(() => {
        const handleShowToast = (event: CustomEvent) => {
            const { severity, summary, detail } = event.detail;
            toastRef.current?.show({
                severity,
                summary,
                detail,
                life: 3000,
            });
        };

        window.addEventListener('show-toast', handleShowToast as EventListener);

        return () => {
            window.removeEventListener('show-toast', handleShowToast as EventListener);
        };
    }, []);

    const showToast = (severity: ToastSeverity, summary: string, detail: string) => {
        toastRef.current?.show({
            severity,
            summary,
            detail,
            life: 3000,
        });
    };

    return (
        <ToastContext.Provider value={{ showToast }}>
            <Toast ref={toastRef} position="top-right" />
            {children}
        </ToastContext.Provider>
    );
};