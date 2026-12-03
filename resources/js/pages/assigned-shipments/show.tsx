import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Building2, MapPin, Package, UserRound } from 'lucide-react';

import PageHeader from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';

type Shipment = {
    id: number;
    code: string;
    company: string | null;
    recipient: string | null;
    address: string | null;
    contact: string | null;
    district: string | null;
    status: string;
    statusLabel: string;
    size: string;
    cargoType: string;
};

type PageProps = { shipment: Shipment };

const statusStyles: Record<string, string> = {
    assigned: 'border-cyan-500/30 bg-cyan-50 text-cyan-800',
    in_transit: 'border-indigo-500/30 bg-indigo-50 text-indigo-800',
};

export default function AssignedShipmentShow() {
    const { shipment } = usePage<PageProps>().props;

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Envíos asignados', href: '/assigned-shipments' },
                { title: shipment.code, href: `/assigned-shipments/${shipment.id}` },
            ]}
        >
            <Head title={`Detalle ${shipment.code}`} />
            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader eyebrow="Mis asignaciones" title="Detalle del envío asignado" description="Información de un envío asignado a tu cuenta.">
                    <Button asChild variant="outline">
                        <Link href="/assigned-shipments">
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
                            <Building2 className="text-brand mt-0.5 size-5" aria-hidden="true" />
                            <div>
                                <dt className="text-muted-foreground text-sm">Empresa</dt>
                                <dd className="mt-1 font-medium">{shipment.company ?? '—'}</dd>
                            </div>
                        </div>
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
                                <dt className="text-muted-foreground text-sm">Dirección</dt>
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
                    </dl>
                </section>
            </div>
        </AppLayout>
    );
}
