import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, MapPin, Package, UserRound } from 'lucide-react';

import PageHeader from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';

type Shipment = {
    id: number;
    code: string;
    recipient: string | null;
    address: string | null;
    contact: string | null;
    district: string | null;
    status: string;
    statusLabel: string;
    size: string;
    cargoType: string;
    registeredAt: string | null;
};

type PageProps = { shipment: Shipment };

const statusStyles: Record<string, string> = {
    registered: 'border-amber-500/30 bg-amber-50 text-amber-800',
    assigned: 'border-cyan-500/30 bg-cyan-50 text-cyan-800',
    in_transit: 'border-indigo-500/30 bg-indigo-50 text-indigo-800',
    delivered: 'border-emerald-500/30 bg-emerald-50 text-emerald-800',
    returned: 'border-violet-500/30 bg-violet-50 text-violet-800',
    cancelled: 'border-red-500/30 bg-red-500/10 text-red-800',
};

export default function ShipmentShow() {
    const { shipment } = usePage<PageProps>().props;

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Mis envíos', href: '/shipments' },
                { title: shipment.code, href: `/shipments/${shipment.id}` },
            ]}
        >
            <Head title={`Detalle ${shipment.code}`} />
            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader eyebrow="Mi empresa" title="Detalle del envío" description="Información del envío registrado por tu empresa.">
                    <Button asChild variant="outline">
                        <Link href="/shipments">
                            <ArrowLeft aria-hidden="true" />
                            Volver a mis envíos
                        </Link>
                    </Button>
                </PageHeader>

                <section className="bg-card rounded-xl border p-5 sm:p-7" aria-label="Información del envío">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-5">
                        <div>
                            <p className="text-muted-foreground text-sm">Código del envío</p>
                            <h2 className="mt-1 text-2xl font-semibold">{shipment.code}</h2>
                        </div>
                        <Badge variant="outline" className={statusStyles[shipment.status]}>
                            {shipment.statusLabel}
                        </Badge>
                    </div>
                    <dl className="grid gap-6 pt-5 sm:grid-cols-2">
                        <div className="flex gap-3">
                            <UserRound className="text-brand mt-0.5 size-5" aria-hidden="true" />
                            <div>
                                <dt className="text-muted-foreground text-sm">Destinatario</dt>
                                <dd className="mt-1 font-medium">{shipment.recipient ?? 'No especificado'}</dd>
                                <dd className="text-muted-foreground mt-1 text-sm">{shipment.contact ?? 'Sin contacto registrado'}</dd>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <MapPin className="text-brand mt-0.5 size-5" aria-hidden="true" />
                            <div>
                                <dt className="text-muted-foreground text-sm">Dirección de entrega</dt>
                                <dd className="mt-1 font-medium">{shipment.address ?? 'No especificada'}</dd>
                                <dd className="text-muted-foreground mt-1 text-sm">{shipment.district ?? 'Distrito no disponible'}</dd>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <Package className="text-brand mt-0.5 size-5" aria-hidden="true" />
                            <div>
                                <dt className="text-muted-foreground text-sm">Paquete</dt>
                                <dd className="mt-1 font-medium">
                                    {shipment.size} · {shipment.cargoType}
                                </dd>
                            </div>
                        </div>
                        <div>
                            <dt className="text-muted-foreground text-sm">Fecha de registro</dt>
                            <dd className="mt-1 font-medium">
                                {shipment.registeredAt
                                    ? new Intl.DateTimeFormat('es-SV', { dateStyle: 'medium', timeStyle: 'short' }).format(
                                          new Date(shipment.registeredAt),
                                      )
                                    : '—'}
                            </dd>
                        </div>
                    </dl>
                </section>
            </div>
        </AppLayout>
    );
}
