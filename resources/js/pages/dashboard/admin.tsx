import { Link, usePage } from '@inertiajs/react';
import { Building2, ClipboardList, MapPinned, UsersRound } from 'lucide-react';

import DashboardPage from '@/components/dashboard-page';
import DashboardStatCard from '@/components/dashboard-stat-card';
import DashboardTable from '@/components/dashboard-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type Delivery = {
    id: number;
    code: string;
    company: string | null;
    recipient: string | null;
    deliveredAt: string | null;
};

type PageProps = {
    overview: { companies: number; managers: number; deliveries: number; zonesWithManager: number; shipments: number };
    statuses: { key: string; label: string; count: number }[];
    deliveries: Delivery[];
    access: { companies: string | null; managers: string | null; emergency: string | null; audit: string | null; reports: string | null };
};

const statusStyles: Record<string, string> = {
    registered: 'border-amber-500/30 bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300',
    assigned: 'border-cyan-500/30 bg-cyan-50 text-cyan-800 dark:bg-cyan-950/30 dark:text-cyan-300',
    in_transit: 'border-blue-500/30 bg-blue-50 text-blue-800 dark:bg-blue-950/30 dark:text-blue-300',
    delivered: 'border-emerald-500/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300',
    returned: 'border-violet-500/30 bg-violet-50 text-violet-800 dark:bg-violet-950/30 dark:text-violet-300',
};

function formatDate(value: string | null) {
    return value ? new Intl.DateTimeFormat('es-SV', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value)) : 'Sin fecha registrada';
}

export default function AdminDashboard() {
    const { overview, statuses, deliveries, access } = usePage<PageProps>().props;
    const cards = [
        { label: 'Empresas registradas', value: overview.companies, icon: Building2 },
        { label: 'Gerentes', value: overview.managers, icon: UsersRound },
        { label: 'Entregas completadas', value: overview.deliveries, icon: ClipboardList },
        { label: 'Zonas con gerente', value: overview.zonesWithManager, icon: MapPinned },
    ];
    const shortcuts = [
        ['Registrar empresa', access.companies],
        ['Registrar gerente', access.managers],
        ['Editar emergencia', access.emergency],
        ['Consultar auditoría', access.audit],
    ] as const;

    return (
        <DashboardPage
            title="Dashboard general"
            eyebrow="Administración general"
            description="Resumen global autorizado de las operaciones de DashBox."
            breadcrumb="Administración"
            action={
                access.reports ? (
                    <Button asChild className="shrink-0">
                        <Link href={access.reports}>Consultar historial</Link>
                    </Button>
                ) : undefined
            }
        >
            <dl className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => (
                    <DashboardStatCard key={card.label} {...card} />
                ))}
            </dl>

            <DashboardTable title="Entregas completadas">
                <div className="overflow-x-auto">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Envío</th>
                                <th>Empresa</th>
                                <th>Destinatario</th>
                                <th>Entrega</th>
                                <th>Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            {deliveries.map((delivery) => (
                                <tr key={delivery.id}>
                                    <td className="font-semibold whitespace-nowrap">{delivery.code}</td>
                                    <td>{delivery.company ?? '—'}</td>
                                    <td>{delivery.recipient ?? '—'}</td>
                                    <td className="whitespace-nowrap">{formatDate(delivery.deliveredAt)}</td>
                                    <td>
                                        {access.reports ? (
                                            <Link className="text-brand text-sm font-medium hover:underline" href={access.reports}>
                                                Ver historial
                                            </Link>
                                        ) : (
                                            '—'
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {deliveries.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="empty">
                                        Todavía no hay entregas completadas.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </DashboardTable>

            <section className="bg-card rounded-xl border p-5" aria-labelledby="system-statuses">
                <h2 id="system-statuses" className="font-semibold">
                    Estados del sistema
                </h2>
                <p className="text-muted-foreground mt-1 text-sm">
                    Estados posibles, no pasos obligatorios. Los envíos inician como Pendiente; las devoluciones siguen el flujo existente.
                </p>
                <ul className="mt-4 flex flex-wrap gap-2">
                    {statuses.map((status) => (
                        <li key={status.key}>
                            <Badge variant="outline" className={statusStyles[status.key]}>
                                {status.label}: {status.count}
                            </Badge>
                        </li>
                    ))}
                </ul>
            </section>

            <nav aria-label="Accesos rápidos" className="flex flex-wrap gap-3">
                {shortcuts.map(
                    ([label, href]) =>
                        href && (
                            <Button key={label} asChild variant="outline">
                                <Link href={href}>{label}</Link>
                            </Button>
                        ),
                )}
            </nav>
            <p className="text-muted-foreground text-xs">Las cifras corresponden a los registros disponibles del sistema.</p>
        </DashboardPage>
    );
}
