import { Link, usePage } from '@inertiajs/react';
import { Building2, ClipboardCheck, Truck, UsersRound } from 'lucide-react';

import DashboardPage from '@/components/dashboard-page';
import DashboardStatCard from '@/components/dashboard-stat-card';
import DashboardTable from '@/components/dashboard-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type PendingShipment = { id: number; code: string; company: string | null; recipient: string | null; status: 'registered' };
type PageProps = {
    zone: string;
    overview: { pending: number; vehicles: number; transporters: number; delivered: number };
    pendingShipments: PendingShipment[];
    access: { assign: string | null; vehicles: string | null; transporters: string | null; returns: string | null; reports: string | null };
};

export default function ManagerDashboard() {
    const { zone, overview, pendingShipments, access } = usePage<PageProps>().props;
    const cards = [
        { label: 'Envíos pendientes', value: overview.pending, icon: Building2, note: `Por asignar en ${zone}` },
        { label: 'Vehículos registrados', value: overview.vehicles, icon: Truck, note: 'A cargo de tu zona' },
        { label: 'Transportistas', value: overview.transporters, icon: UsersRound, note: 'Registrados en tu zona' },
        { label: 'Entregas completadas', value: overview.delivered, icon: ClipboardCheck, note: `Historial de ${zone}` },
    ];
    const shortcuts = [
        ['Registrar vehículo', access.vehicles],
        ['Registrar transportista', access.transporters],
        ['Registrar devolución', access.returns],
        ['Ver historial de zona', access.reports],
    ] as const;

    return (
        <DashboardPage
            title="Dashboard de zona"
            eyebrow={`Zona ${zone}`}
            description={`Resumen de ${zone}. Las cifras y operaciones se limitan a la zona asignada.`}
            breadcrumb="Operaciones de zona"
            action={
                access.assign ? (
                    <Button asChild>
                        <Link href={access.assign}>Asignar envío</Link>
                    </Button>
                ) : undefined
            }
        >
            <dl className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => (
                    <DashboardStatCard key={card.label} {...card} />
                ))}
            </dl>

            <DashboardTable title="Pendientes de asignación">
                <div className="overflow-x-auto">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Envío</th>
                                <th>Empresa</th>
                                <th>Destinatario</th>
                                <th>Estado</th>
                                <th>Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pendingShipments.map((shipment) => (
                                <tr key={shipment.id}>
                                    <td className="font-semibold whitespace-nowrap">{shipment.code}</td>
                                    <td>{shipment.company ?? '—'}</td>
                                    <td>{shipment.recipient ?? '—'}</td>
                                    <td>
                                        <Badge variant="outline" className="border-amber-500/30 bg-amber-50 text-amber-800">
                                            Pendiente
                                        </Badge>
                                    </td>
                                    <td>
                                        {access.assign ? (
                                            <Link
                                                className="text-brand text-sm font-medium hover:underline"
                                                href={`/unassigned-shipments/${shipment.id}/assign`}
                                            >
                                                Asignar envío
                                            </Link>
                                        ) : (
                                            '—'
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {pendingShipments.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="empty">
                                        No hay envíos pendientes de asignación en tu zona.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </DashboardTable>

            <div className="border-brand/10 bg-brand/5 text-brand dark:text-brand-light rounded-xl border p-4">
                <p className="font-medium">Solo operaciones de tu zona</p>
                <p className="mt-1 text-sm">La zona y disponibilidad del transportista se validan antes de asignar cada envío.</p>
            </div>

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
        </DashboardPage>
    );
}
