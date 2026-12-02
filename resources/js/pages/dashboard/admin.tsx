import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight, Building2, PackageOpen, Truck, UsersRound } from 'lucide-react';

import PageHeader from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';

type ShipmentStatus = {
    key: string;
    label: string;
    count: number;
};

type RecentShipment = {
    id: number;
    code: string;
    company: string | null;
    recipient: string | null;
    status: string;
    statusLabel: string;
    registeredOn: string | null;
};

type AdminDashboardProps = {
    overview: { shipments: number; pending: number; inTransit: number; companies: number; managers: number };
    statuses: ShipmentStatus[];
    recentShipments: RecentShipment[];
    canViewReports: boolean;
};

const numberFormat = new Intl.NumberFormat('es-SV');
const dateFormat = new Intl.DateTimeFormat('es-SV', { dateStyle: 'short', timeZone: 'UTC' });

const statusStyles: Record<string, { bar: string; badge: string }> = {
    registered: { bar: 'bg-amber-500', badge: 'border-amber-500/30 text-amber-800 dark:text-amber-300' },
    assigned: { bar: 'bg-cyan-600', badge: 'border-cyan-500/30 text-cyan-800 dark:text-cyan-300' },
    in_transit: { bar: 'bg-blue-600', badge: 'border-blue-500/30 text-blue-800 dark:text-blue-300' },
    delivered: { bar: 'bg-emerald-600', badge: 'border-emerald-500/30 text-emerald-800 dark:text-emerald-300' },
    returned: { bar: 'bg-violet-600', badge: 'border-violet-500/30 text-violet-800 dark:text-violet-300' },
    cancelled: { bar: 'bg-slate-500', badge: 'border-slate-500/30 text-slate-700 dark:text-slate-300' },
};

export default function AdminDashboard({ overview, statuses, recentShipments, canViewReports }: AdminDashboardProps) {
    const cards = [
        { label: 'Envíos pendientes', value: overview.pending, Icon: PackageOpen },
        { label: 'En camino', value: overview.inTransit, Icon: Truck },
        { label: 'Empresas activas', value: overview.companies, Icon: Building2 },
        { label: 'Gerentes activos', value: overview.managers, Icon: UsersRound },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'Dashboard', href: '/dashboard' }]}>
            <Head title="Dashboard" />

            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader
                    eyebrow="Administración general"
                    title="Resumen operativo"
                    description="Consultá el estado de los envíos y la actividad de todas las zonas."
                >
                    {canViewReports && (
                        <Button asChild variant="outline" className="shrink-0">
                            <Link href="/reports?view=shipments">
                                Ver reporte <ArrowUpRight aria-hidden="true" />
                            </Link>
                        </Button>
                    )}
                </PageHeader>

                <dl className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
                    {cards.map(({ label, value, Icon }) => (
                        <div key={label} className="bg-card flex items-center gap-3 rounded-xl border p-4 xl:p-5">
                            <span className="bg-brand/10 text-brand dark:text-brand-light grid size-10 shrink-0 place-items-center rounded-lg">
                                <Icon className="size-5" aria-hidden="true" />
                            </span>
                            <div>
                                <dt className="text-muted-foreground text-sm">{label}</dt>
                                <dd className="mt-0.5 text-2xl font-semibold tabular-nums">{numberFormat.format(value)}</dd>
                            </div>
                        </div>
                    ))}
                </dl>

                <div className="grid items-start gap-5 xl:grid-cols-[minmax(16rem,1fr)_minmax(0,2fr)]">
                    <section className="bg-card rounded-xl border" aria-labelledby="dashboard-statuses">
                        <div className="border-b px-5 py-4">
                            <h2 id="dashboard-statuses" className="font-semibold">
                                Estado de los envíos
                            </h2>
                            <p className="text-muted-foreground mt-1 text-sm">
                                {numberFormat.format(overview.shipments)} {overview.shipments === 1 ? 'envío registrado' : 'envíos registrados'}
                            </p>
                        </div>
                        <ul className="grid gap-4 p-5">
                            {statuses.map(({ key, label, count }) => (
                                <li key={key} className="space-y-1.5">
                                    <div className="flex justify-between gap-3 text-sm">
                                        <span>{label}</span>
                                        <span className="font-medium tabular-nums">{numberFormat.format(count)}</span>
                                    </div>
                                    <div className="bg-muted h-1.5 overflow-hidden rounded-full" aria-hidden="true">
                                        <div
                                            className={`h-full rounded-full ${statusStyles[key]?.bar ?? 'bg-brand'}`}
                                            style={{ width: `${overview.shipments ? (count / overview.shipments) * 100 : 0}%` }}
                                        />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="bg-card min-w-0 rounded-xl border" aria-labelledby="dashboard-activity">
                        <h2 id="dashboard-activity" className="px-5 py-4 font-semibold">
                            Últimos envíos registrados
                        </h2>
                        <div className="overflow-x-auto">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Envío</th>
                                        <th scope="col">Empresa y destinatario</th>
                                        <th scope="col">Fecha</th>
                                        <th scope="col">Estado</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentShipments.map((shipment) => (
                                        <tr key={shipment.id}>
                                            <td className="font-semibold whitespace-nowrap">{shipment.code}</td>
                                            <td>
                                                <p className="font-medium">{shipment.company ?? '—'}</p>
                                                <p className="text-muted-foreground mt-0.5 text-xs">{shipment.recipient ?? '—'}</p>
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {shipment.registeredOn ? dateFormat.format(new Date(shipment.registeredOn)) : '—'}
                                            </td>
                                            <td>
                                                <Badge variant="outline" className={statusStyles[shipment.status]?.badge}>
                                                    {shipment.statusLabel}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                    {recentShipments.length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="empty">
                                                Todavía no hay envíos registrados.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
