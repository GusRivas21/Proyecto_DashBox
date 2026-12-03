import { Head } from '@inertiajs/react';
import type { ReactNode } from 'react';

import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';

export default function DashboardPage({
    title,
    eyebrow,
    description,
    children,
    action,
    breadcrumb,
}: {
    title: string;
    eyebrow: string;
    description: string;
    children: ReactNode;
    action?: ReactNode;
    breadcrumb: string;
}) {
    return (
        <AppLayout
            breadcrumbs={[
                { title: 'DashBox', href: '/dashboard' },
                { title: breadcrumb, href: '/dashboard' },
            ]}
        >
            <Head title={title} />
            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader eyebrow={eyebrow} title={title} description={description}>
                    {action}
                </PageHeader>
                {children}
            </div>
        </AppLayout>
    );
}
