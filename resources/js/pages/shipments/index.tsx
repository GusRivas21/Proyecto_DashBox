import { Head, usePage } from '@inertiajs/react';
import { useState } from 'react';

import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type ShipmentStatus = 'registered' | 'assigned' | 'in_transit' | 'delivered' | 'returned' | 'cancelled';

type AssignedShipment = {
    id: number;
    size: string;
    cargo_type: string;
    status: ShipmentStatus;
    created_at: string;
    company: { name: string } | null;
    recipient: {
        name: string;
        address: string;
        contact: string | null;
    } | null;
};

type PageProps = {
    shipments: Paginated<AssignedShipment>;
};

const statusLabels: Record<ShipmentStatus, string> = {
    registered: 'Registrado',
    assigned: 'Pendiente',
    in_transit: 'En camino',
    delivered: 'Entregado',
    returned: 'Devuelto',
    cancelled: 'Cancelado',
};

const statusClasses: Record<ShipmentStatus, string> = {
    registered: 'border-slate-300 bg-slate-100 text-slate-700',
    assigned: 'border-amber-300 bg-amber-50 text-amber-800',
    in_transit: 'border-blue-300 bg-blue-50 text-blue-800',
    delivered: 'border-green-300 bg-green-50 text-green-800',
    returned: 'border-orange-300 bg-orange-50 text-orange-800',
    cancelled: 'border-red-300 bg-red-50 text-red-800',
};

function formatDate(value: string) {
    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('es-SV', { dateStyle: 'medium' }).format(date);
}

export default function AssignedShipmentsIndex() {
    const { shipments } = usePage<PageProps>().props;
    const [selectedShipment, setSelectedShipment] = useState<AssignedShipment | null>(null);

    return (
        <AppLayout breadcrumbs={[{ title: 'Mis envíos', href: '/shipments' }]}>
            <Head title="Mis envíos asignados" />

            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader
                    eyebrow="Área del transportista"
                    title="Mis envíos asignados"
                    description="Consulta los envíos asignados y los datos necesarios para identificarlos."
                />

                <section className="bg-card overflow-hidden rounded-xl border">
                    <h2 className="px-5 py-4 text-sm font-semibold">Envíos asignados</h2>

                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Código</th>
                                    <th>Destinatario</th>
                                    <th>Ubicación</th>
                                    <th>Estado</th>
                                    <th>Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                {shipments.data.map((shipment) => (
                                    <tr key={shipment.id}>
                                        <td className="font-semibold">#{shipment.id}</td>
                                        <td>
                                            <div className="font-medium">{shipment.recipient?.name ?? '—'}</div>
                                        </td>
                                        <td>{shipment.recipient?.address ?? '—'}</td>
                                        <td>
                                            <Badge variant="outline" className={statusClasses[shipment.status]}>
                                                {statusLabels[shipment.status]}
                                            </Badge>
                                        </td>
                                        <td>
                                            <Button type="button" variant="outline" size="sm" onClick={() => setSelectedShipment(shipment)}>
                                                Ver detalle
                                            </Button>
                                        </td>
                                    </tr>
                                ))}

                                {shipments.data.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="empty">
                                            No tienes envíos pendientes asignados.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination page={shipments} />
                </section>
            </div>

            <Dialog
                open={selectedShipment !== null}
                onOpenChange={(open) => {
                    if (!open) setSelectedShipment(null);
                }}
            >
                {selectedShipment && (
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Detalle del envío #{selectedShipment.id}</DialogTitle>
                            <DialogDescription>Información registrada para este envío.</DialogDescription>
                        </DialogHeader>

                        <dl className="grid gap-4 py-2 sm:grid-cols-2">
                            <div>
                                <dt className="text-muted-foreground text-xs">Estado</dt>
                                <dd className="mt-1">
                                    <Badge variant="outline" className={statusClasses[selectedShipment.status]}>
                                        {statusLabels[selectedShipment.status]}
                                    </Badge>
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground text-xs">Fecha de registro</dt>
                                <dd className="mt-1 font-medium">{formatDate(selectedShipment.created_at)}</dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground text-xs">Empresa</dt>
                                <dd className="mt-1 font-medium">{selectedShipment.company?.name ?? '—'}</dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground text-xs">Tipo y tamaño de carga</dt>
                                <dd className="mt-1 font-medium">
                                    {selectedShipment.cargo_type} · {selectedShipment.size}
                                </dd>
                            </div>
                            <div className="sm:col-span-2">
                                <dt className="text-muted-foreground text-xs">Destinatario</dt>
                                <dd className="mt-1 font-medium">{selectedShipment.recipient?.name ?? '—'}</dd>
                            </div>
                            <div className="sm:col-span-2">
                                <dt className="text-muted-foreground text-xs">Dirección</dt>
                                <dd className="mt-1">{selectedShipment.recipient?.address ?? '—'}</dd>
                            </div>
                            <div className="sm:col-span-2">
                                <dt className="text-muted-foreground text-xs">Contacto</dt>
                                <dd className="mt-1">{selectedShipment.recipient?.contact ?? '—'}</dd>
                            </div>
                        </dl>
                    </DialogContent>
                )}
            </Dialog>
        </AppLayout>
    );
}
