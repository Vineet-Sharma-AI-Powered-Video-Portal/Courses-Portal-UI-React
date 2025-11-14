import { Metadata } from 'next';
import Layout from '../../layout/Layout';

interface CourseLayoutProps {
    children: React.ReactNode;
}

export const metadata: Metadata = {
    title: 'Course Details - Courses Portal',
    description: 'View detailed information about the course',
};

export default function CourseLayout({ children }: CourseLayoutProps) {
    return <Layout>{children}</Layout>;
}