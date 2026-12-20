import { Link, usePage } from '@inertiajs/react';
import { Bell, Building2, ChevronRight, CircleHelp } from 'lucide-react';
import { Fragment } from 'react';

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarTrigger } from '@/components/ui/sidebar';

type Crumb = { title: string; href: string };

type Props = {
    breadcrumbs?: Crumb[];
    /** Nombre del espacio de trabajo que se muestra a la derecha */
    workspace?: string;
    /** Ruta del centro de ayuda */
    helpHref?: string;
    /** Ruta de la bandeja de notificaciones */
    notificationsHref?: string;
    /** Cantidad de notificaciones sin leer (0 oculta el indicador) */
    unreadNotifications?: number;
};

type SharedProps = {
    auth: { user: { name: string; email: string } | null };
};

const iconButton =
    'relative inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors ' +
    'hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none md:size-9';

export default function AppTopbar({
    breadcrumbs = [],
    workspace = 'Espacio de trabajo',
    helpHref = '/help',
    notificationsHref = '/notifications',
    unreadNotifications = 0,
}: Props) {
    const { auth } = usePage<SharedProps>().props;
    const user = auth.user;
    const initial = user?.name?.trim()[0]?.toUpperCase() ?? 'U';

    return (
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b bg-white dark:bg-background px-4 md:px-8">
            {/* Izquierda: menú (móvil) + migas de pan */}
            <div className="flex min-w-0 items-center gap-3">
                <SidebarTrigger className="-ml-1 md:hidden" />

                <nav aria-label="Migas de pan" className="min-w-0">
                    <ol className="flex items-center gap-2 text-sm">
                        {breadcrumbs.map((crumb, i) => {
                            const isLast = i === breadcrumbs.length - 1;

                            return (
                                <Fragment key={crumb.href}>
                                    {i === 0 && (
                                        <li aria-hidden className="hidden text-muted-foreground sm:block">
                                            <Building2 className="size-4" />
                                        </li>
                                    )}

                                    <li className={isLast ? 'min-w-0' : 'hidden min-w-0 sm:block'}>
                                        {isLast ? (
                                            <span
                                                aria-current="page"
                                                className="block truncate font-medium text-foreground"
                                            >
                                                {crumb.title}
                                            </span>
                                        ) : (
                                            <Link
                                                href={crumb.href}
                                                className="rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                                            >
                                                {crumb.title}
                                            </Link>
                                        )}
                                    </li>

                                    {!isLast && (
                                        <li aria-hidden className="hidden text-muted-foreground/60 sm:block">
                                            <ChevronRight className="size-3.5" />
                                        </li>
                                    )}
                                </Fragment>
                            );
                        })}
                    </ol>
                </nav>
            </div>

            {/* Derecha: espacio de trabajo, ayuda, notificaciones y cuenta */}
            <div className="flex shrink-0 items-center gap-1">
                <span className="mr-2 hidden items-center gap-2 text-xs font-medium text-brand dark:text-brand-light lg:flex">
                    <span className="size-1.5 rounded-full bg-primary" />
                    {workspace}
                </span>

                <span aria-hidden className="mr-2 hidden h-6 w-px bg-border lg:block" />

                <Link href={helpHref} className={iconButton} aria-label="Centro de ayuda">
                    <CircleHelp className="size-[18px]" />
                </Link>

                <Link
                    href={notificationsHref}
                    className={iconButton}
                    aria-label={
                        unreadNotifications > 0
                            ? `Notificaciones, ${unreadNotifications} sin leer`
                            : 'Notificaciones'
                    }
                >
                    <Bell className="size-[18px]" />
                    {unreadNotifications > 0 && (
                        <span className="absolute top-2 right-2 size-2 rounded-full bg-red-500 ring-2 ring-background" />
                    )}
                </Link>
            </div>
        </header>
    );
}