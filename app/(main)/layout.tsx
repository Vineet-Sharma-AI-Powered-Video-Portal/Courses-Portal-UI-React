import { Metadata } from 'next';
import Layout from '../../layout/Layout';

interface AppLayoutProps {
    children: React.ReactNode;
}

export const metadata: Metadata = {
    title: 'Courses-Portal',
    description: 'The ultimate collection of design-agnostic, flexible and accessible React UI Components.',
    robots: { index: false, follow: false },
    viewport: { initialScale: 1, width: 'device-width' },
    /* openGraph: {
        type: 'website',
        title: 'Courses-Portal-REACT',
        url: 'https://sakai.primereact.org/',
        description: 'The ultimate collection of design-agnostic, flexible and accessible React UI Components.',
        images: ['https://www.primefaces.org/static/social/sakai-react.png'],
        ttl: 604800
    }, */
    icons: {
        icon: '/favicon.ico'
    }
};

export default function AppLayout({ children }: AppLayoutProps) {
    return <Layout>{children}</Layout>;
}

// import { ReactNode } from 'react';
// import AppSidebar from '@/layout/AppSidebar';
// import AppTopbar from '@/layout/AppTopbar';

// interface MainLayoutProps {
//   children: ReactNode;
// }

// export default function MainLayout({ children }: MainLayoutProps) {
//   return (
//     <div className="main-layout">
//       <AppTopbar />
//       <div className="layout-content">
//         <AppSidebar />
//         <main className="main-content">
//           {children}
//         </main>
//       </div>
//     </div>
//   );
// }