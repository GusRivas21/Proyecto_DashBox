<<<<<<< HEAD
import { Head, Link, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';

import FlashMessage from '@/components/flash-message';
import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import RowActions from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type Status = 'registered' | 'assigned' | 'in_transit' | 'delivered' | 'returned' | 'cancelled';
type StatusFilter = 'all' | Status;

type Shipment = {
    id: number;
    recipient: string | null;
    size: string;
    cargo_type: string;
    status: Status;
    created_at: string;
    editable: boolean;
};

type PageProps = {
    shipments: Paginated<Shipment>;
    filters: { search: string; status: StatusFilter; date_from: string; date_to: string };
    errors?: { date_from?: string; date_to?: string };
    flash?: {
        success?: string | null;
        error?: string | null;
    };
    auth: { user: { permissions: string[] } | null };
};

const sizeLabel: Record<string, string> = {
    small: 'Pequeño',
    medium: 'Mediano',
    large: 'Grande',
};

const cargoLabel: Record<string, string> = {
    fragile: 'Frágil',
    neutral: 'Neutro',
    heavy: 'Pesado',
};

const statusLabel: Record<Status, string> = {
    registered: 'Pendiente',
    assigned: 'Asignado',
=======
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
>>>>>>> feat/manage-assigned-orders
    in_transit: 'En camino',
    delivered: 'Entregado',
    returned: 'Devuelto',
    cancelled: 'Cancelado',
};

<<<<<<< HEAD
const statusClass: Record<Status, string> = {
    registered: 'text-amber-700 dark:text-amber-400',
    assigned: 'text-blue-700 dark:text-blue-400',
    in_transit: 'text-blue-700 dark:text-blue-400',
    delivered: 'text-green-700 dark:text-green-400',
    returned: 'text-muted-foreground',
    cancelled: 'text-red-700 dark:text-red-400',
};

const date = (d: string) => d.split('-').reverse().join('/');

export default function ShipmentsIndex() {
    const { shipments, filters, flash, auth, errors } = usePage<PageProps>().props;
    const [dateFrom, setDateFrom] = useState(filters.date_from);
    const [dateTo, setDateTo] = useState(filters.date_to);
    const invalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);
    const dateQuery = useMemo(
        () => ({ date_from: dateFrom || undefined, date_to: dateTo || undefined }),
        [dateFrom, dateTo],
    );
    const permissions = auth.user?.permissions ?? [];
    const canCreate = permissions.includes('shipments.create');
    const canUpdate = permissions.includes('shipments.edit');
    const canDelete = permissions.includes('shipments.delete');
    const { search, setSearch, status, setStatus, hasFilters } = useListFilters<StatusFilter>('/shipments', filters, 'status', {
        query: dateQuery,
        enabled: !invalidRange,
    });

    return (
        <AppLayout breadcrumbs={[{ title: 'Envíos', href: '/shipments' }]}>
            <Head title="Envíos" />

            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader
                    eyebrow="Mi empresa"
                    title="Envíos"
                    description="Registra tus pedidos y consulta el estado de cada envío."
                >
                    {canCreate && (
                        <Link href="/shipments/create" className="btn-brand">
                            Registrar envío
                        </Link>
                    )}
                </PageHeader>

                <FlashMessage
                    message={flash?.success}
                    type="success"
                />

                <FlashMessage
                    message={flash?.error}
                    type="error"
                />

                {/* Filtros */}
                <div className="flex flex-wrap items-start gap-4">
                    <div className="grid w-full gap-1.5 sm:w-64">
                        <Label htmlFor="search" className="text-xs">
                            Buscar envío
                        </Label>
                        <Input
                            id="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Destinatario, tamaño o naturaleza"
                        />
                    </div>

                    <div className="grid w-full gap-1.5 sm:w-48">
                        <Label htmlFor="status" className="text-xs">
                            Estado
                        </Label>
                        <Select value={status} onValueChange={(value) => setStatus(value as StatusFilter)}>
                            <SelectTrigger id="status">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="[&_[data-radix-select-viewport]]:h-auto">
                                <SelectItem value="all">Todos</SelectItem>
                                <SelectItem value="registered">Pendientes</SelectItem>
                                <SelectItem value="assigned">Asignados</SelectItem>
                                <SelectItem value="in_transit">En camino</SelectItem>
                                <SelectItem value="delivered">Entregados</SelectItem>
                                <SelectItem value="returned">Devueltos</SelectItem>
                                <SelectItem value="cancelled">Cancelados</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="w-full sm:w-40">
                        <DatePicker
                            label="Fecha de registro desde"
                            value={dateFrom}
                            onChange={setDateFrom}
                            invalid={invalidRange}
                            error={errors?.date_from}
                        />
                    </div>

                    <div className="w-full sm:w-40">
                        <DatePicker
                            label="Fecha de registro hasta"
                            value={dateTo}
                            onChange={setDateTo}
                            invalid={invalidRange}
                            error={invalidRange ? 'La fecha final debe ser igual o posterior a la inicial.' : errors?.date_to}
                        />
                    </div>
                </div>

                {/* Tabla */}
                <div className="rounded-xl border bg-card">
                    <h2 className="px-5 py-4 text-sm font-semibold">Envíos registrados</h2>
=======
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
>>>>>>> feat/manage-assigned-orders

                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead>
                                <tr>
<<<<<<< HEAD
                                    <th>Envío</th>
                                    <th>Destinatario</th>
                                    <th>Tamaño</th>
                                    <th>Naturaleza</th>
                                    <th>Fecha</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>
                                {shipments.data.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="empty">
                                            {hasFilters
                                                ? 'No se encontraron envíos con esos filtros.'
                                                : 'Aún no has registrado envíos.'}
                                        </td>
                                    </tr>
                                )}

                                {shipments.data.map((s) => (
                                    <tr key={s.id}>
                                        {/* Envío */}
                                        <td className="font-semibold">#{s.id}</td>

                                        {/* Destinatario */}
                                        <td>{s.recipient ?? '—'}</td>

                                        {/* Tamaño */}
                                        <td>{sizeLabel[s.size] ?? s.size}</td>

                                        {/* Naturaleza */}
                                        <td>{cargoLabel[s.cargo_type] ?? s.cargo_type}</td>

                                        {/* Fecha */}
                                        <td>{date(s.created_at)}</td>

                                        {/* Estado */}
                                        <td><Badge variant="outline" className={statusClass[s.status]}>{statusLabel[s.status] ?? s.status}</Badge></td>

                                        {/* Acciones */}
                                        <td>
                                            <RowActions
                                                editHref={
                                                    canUpdate && s.editable
                                                        ? `/shipments/${s.id}/edit`
                                                        : undefined
                                                }
                                                deleteHref={
                                                    canDelete && s.editable
                                                        ? `/shipments/${s.id}`
                                                        : undefined
                                                }
                                                confirmTitle="¿Cancelar envío?"
                                                confirmMessage="El envío pasará a estado cancelado y ya no podrá modificarse. Solo se pueden cancelar envíos pendientes."
                                                confirmButtonText="Confirmar cancelación"
                                            />
                                        </td>
                                    </tr>
                                ))}
=======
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
>>>>>>> feat/manage-assigned-orders
                            </tbody>
                        </table>
                    </div>

                    <Pagination page={shipments} />
<<<<<<< HEAD
                </div>
            </div>
=======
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
>>>>>>> feat/manage-assigned-orders
        </AppLayout>
    );
}
