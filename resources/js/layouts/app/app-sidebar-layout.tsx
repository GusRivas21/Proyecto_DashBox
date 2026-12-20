import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import AppTopbar from '@/components/app-topbar';
import { type BreadcrumbItem } from '@/types';

export default function AppSidebarLayout({ children, breadcrumbs = [] }: { children: React.ReactNode; breadcrumbs?: BreadcrumbItem[] }) {
    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent variant="sidebar" className="!bg-[#e8eef2] dark:!bg-background">
                <AppTopbar breadcrumbs={breadcrumbs} />
                {children}
            </AppContent>
        </AppShell>
    );
}