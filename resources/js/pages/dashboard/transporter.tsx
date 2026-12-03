import { Link, usePage } from '@inertiajs/react';
import { ClipboardCheck, Package, Truck, UserRound } from 'lucide-react';

import DashboardPage from '@/components/dashboard-page';
import DashboardStatCard from '@/components/dashboard-stat-card';
import DashboardTable from '@/components/dashboard-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type ActiveShipment = { id: number; code: string; recipient: string | null; district: string | null; status: string; statusLabel: string };
type PageProps = {
    overview: { assigned: number; inTransit: number; delivered: number; vehicle: number };
    vehicle: { plate: string; description: string } | null;
    activeShipments: ActiveShipment[];
    access: { shipments: string | null; deliveries: string | null };
};

const statusStyles: Record<string, string> = {
    assigned: 'border-cyan-500/30 bg-cyan-50 text-cyan-800',
    in_transit: 'border-indigo-500/30 bg-indigo-50 text-indigo-800',
};

export default function TransporterDashboard() {
    const { overview, vehicle, activeShipments, access } = usePage<PageProps>().props;
    const cards = [
        { label: 'Asignados', value: overview.assigned, icon: Package, note: 'A tu cuenta' },
        { label: 'En camino', value: overview.inTransit, icon: Truck, note: 'Traslado en curso' },
        { label: 'Entregas registradas', value: overview.delivered, icon: ClipboardCheck, note: 'Entregas completadas' },
        { label: 'Vehículo asociado', value: overview.vehicle, icon: UserRound, note: vehicle?.plate ?? 'Sin vehículo asociado' },
    ];

    return (
        <DashboardPage
            title="Dashboard del transportista"
            eyebrow="Mis asignaciones"
            description="Resumen personal de tus asignaciones y entregas."
            breadcrumb="Entregas"
            action={
                access.shipments ? (
                    <Button asChild>
                        <Link href={access.shipments}>Ver mis envíos</Link>
                    </Button>
                ) : undefined
            }
        >
            <dl className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => (
                    <DashboardStatCard key={card.label} {...card} />
                ))}
            </dl>

            <DashboardTable title="Tus envíos activos">
                <div className="overflow-x-auto">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Envío</th>
                                <th>Destinatario</th>
                                <th>Distrito</th>
                                <th>Estado</th>
                                <th>Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            {activeShipments.map((shipment) => (
                                <tr key={shipment.id}>
                                    <td className="font-semibold whitespace-nowrap">{shipment.code}</td>
                                    <td>{shipment.recipient ?? '—'}</td>
                                    <td>{shipment.district ?? '—'}</td>
                                    <td>
                                        <Badge variant="outline" className={statusStyles[shipment.status]}>
                                            {shipment.statusLabel}
                                        </Badge>
                                    </td>
                                    <td>
                                        <Link className="text-brand text-sm font-medium hover:underline" href={`/assigned-shipments/${shipment.id}`}>
                                            Ver detalle
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                            {activeShipments.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="empty">
                                        No tienes envíos asignados o en camino.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </DashboardTable>

            {vehicle && (
                <section className="bg-card flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5" aria-label="Vehículo asociado">
                    <div className="flex items-center gap-3">
                        <Truck className="text-brand size-6" aria-hidden="true" />
                        <div>
                            <p className="text-muted-foreground text-sm">Tu vehículo</p>
                            <p className="mt-1 text-lg font-semibold">
                                {vehicle.plate} · {vehicle.description}
                            </p>
                        </div>
                    </div>
                </section>
            )}

            <nav aria-label="Accesos rápidos" className="flex flex-wrap gap-3">
                {access.shipments && (
                    <Button asChild variant="outline">
                        <Link href={access.shipments}>Ver detalle asignado</Link>
                    </Button>
                )}
                {access.deliveries && (
                    <Button asChild variant="outline">
                        <Link href={access.deliveries}>Mis entregas registradas</Link>
                    </Button>
                )}
            </nav>
            <div className="border-brand/10 bg-brand/5 text-brand dark:text-brand-light rounded-xl border p-4">
                <p className="font-medium">Entrega de envíos</p>
                <p className="mt-1 text-sm">
                    Actualiza a En camino antes de registrar la entrega y sigue los requisitos de evidencia de la pantalla de entrega.
                </p>
            </div>
            <p className="text-muted-foreground text-xs">Los datos están limitados a tus asignaciones y entregas.</p>
        </DashboardPage>
    );
}
