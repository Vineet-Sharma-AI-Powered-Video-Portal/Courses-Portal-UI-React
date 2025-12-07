import { Metadata } from 'next';
import Layout from '../../layout/Layout';
import { ConfirmDialog } from 'primereact/confirmdialog';

interface AppLayoutProps {
    children: React.ReactNode;
}

export const metadata: Metadata = {
    title: 'Courses-Portal',
    description: 'The ultimate collection of design-agnostic, flexible and accessible React UI Components.',
    robots: { index: false, follow: false },
    viewport: { initialScale: 1, width: 'device-width' },
    icons: {
        icon: '/favicon.ico'
    }
};

export default function AppLayout({ children }: AppLayoutProps) {
    return (
        <>
            <ConfirmDialog />
            <Layout>{children}</Layout>
        </>
    );
}