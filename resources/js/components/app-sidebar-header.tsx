import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { type BreadcrumbItem as BreadcrumbItemType } from '@/types';
import { usePage } from '@inertiajs/react';

type HeaderProps = {
    auth: { user: { name: string; roles?: string[] } | null };
    profile?: { name: string; role: string; location: string | null };
    transporter?: { name?: string; zone: string | null };
};

const roleLabels: Record<string, string> = {
    administrator: 'Administrador',
    manager: 'Gerente',
    company: 'Empresa cliente',
    transporter: 'Transportista',
};

export function AppSidebarHeader({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItemType[] }) {
    const { props } = usePage<HeaderProps>();
    const roles = props.auth.user?.roles ?? [];
    const role = ['administrator', 'manager', 'company', 'transporter'].find((value) => roles.includes(value)) ?? roles[0] ?? '';
    const profile = props.profile;
    const name = profile?.name ?? props.transporter?.name ?? props.auth.user?.name;
    const roleLabel = profile?.role ?? roleLabels[role];
    const location = profile?.location ?? props.transporter?.zone;

    return (
        <header className="border-sidebar-border/50 bg-background flex h-16 shrink-0 items-center justify-between gap-3 border-b px-6 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-4">
            <div className="flex items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            {name && (
                <div className="hidden min-w-0 text-right sm:block">
                    <p className="text-foreground truncate text-xs font-semibold">{name}</p>
                    <p className="text-muted-foreground truncate text-[11px]">{[roleLabel, location].filter(Boolean).join(' · ')}</p>
                </div>
            )}
        </header>
    );
}
