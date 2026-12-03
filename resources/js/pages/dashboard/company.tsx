import { Link, usePage } from '@inertiajs/react';
import { ContactRound, Package, PackageCheck, PackageOpen } from 'lucide-react';

import DashboardPage from '@/components/dashboard-page';
import DashboardStatCard from '@/components/dashboard-stat-card';
import DashboardTable from '@/components/dashboard-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type Shipment = { id: number; code: string; recipient: string | null; district: string | null; status: string; statusLabel: string };
type PageProps = {
    overview: { recipients: number; shipments: number; pending: number; delivered: number };
    recentShipments: Shipment[];
    contractActive: boolean;
    access: { createShipment: string | null; createRecipient: string | null; recipients: string | null; shipments: string | null };
};

const badgeStyle: Record<string, string> = {
    registered: 'border-amber-500/30 bg-amber-50 text-amber-800',
    assigned: 'border-cyan-500/30 bg-cyan-50 text-cyan-800',
    in_transit: 'border-indigo-500/30 bg-indigo-50 text-indigo-800',
    delivered: 'border-emerald-500/30 bg-emerald-50 text-emerald-800',
    returned: 'border-violet-500/30 bg-violet-50 text-violet-800',
    cancelled: 'border-red-500/30 bg-red-50 text-red-800',
};

export default function CompanyDashboard() {
    const { overview, recentShipments, contractActive, access } = usePage<PageProps>().props;
    const cards = [
        { label: 'Destinatarios', value: overview.recipients, icon: ContactRound, note: 'Directorio de tu empresa' },
        { label: 'Envíos registrados', value: overview.shipments, icon: Package, note: 'Solo tus registros' },
        { label: 'Envíos pendientes', value: overview.pending, icon: PackageOpen, note: 'Esperan asignación' },
        { label: 'Entregas completadas', value: overview.delivered, icon: PackageCheck, note: 'Envíos entregados' },
    ];
    const shortcuts = [
        ['Crear envío', access.createShipment],
        ['Registrar destinatario', access.createRecipient],
        ['Mis destinatarios', access.recipients],
        ['Consultar estados', access.shipments],
    ] as const;

    return (
        <DashboardPage
            title="Dashboard de empresa"
            eyebrow="Portal de empresa"
            description="Resumen privado de tu empresa y el estado de sus envíos."
            breadcrumb="Portal de empresa"
            action={
                access.createShipment ? (
                    <Button asChild>
                        <Link href={access.createShipment}>Crear envío</Link>
                    </Button>
                ) : undefined
            }
        >
            <dl className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => (
                    <DashboardStatCard key={card.label} {...card} />
                ))}
            </dl>

            <DashboardTable title="Envíos recientes">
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
                            {recentShipments.map((shipment) => (
                                <tr key={shipment.id}>
                                    <td className="font-semibold whitespace-nowrap">{shipment.code}</td>
                                    <td>{shipment.recipient ?? '—'}</td>
                                    <td>{shipment.district ?? '—'}</td>
                                    <td>
                                        <Badge variant="outline" className={badgeStyle[shipment.status]}>
                                            {shipment.statusLabel}
                                        </Badge>
                                    </td>
                                    <td>
                                        <Link className="text-brand text-sm font-medium hover:underline" href={`/shipments/${shipment.id}`}>
                                            Ver detalle
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                            {recentShipments.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="empty">
                                        Aún no has registrado envíos.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </DashboardTable>

            <div
                className={
                    contractActive
                        ? 'rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
                        : 'rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200'
                }
            >
                <p className="font-medium">{contractActive ? 'Contrato vigente' : 'Sin contrato vigente'}</p>
                <p className="mt-1 text-sm">
                    {contractActive
                        ? 'Puedes crear envíos mientras el contrato permanezca vigente.'
                        : 'La creación de envíos requiere un contrato vigente.'}
                </p>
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
            <p className="text-muted-foreground text-xs">La información está limitada a los registros de tu empresa.</p>
        </DashboardPage>
    );
}
