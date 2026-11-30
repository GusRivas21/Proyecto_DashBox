import { Head, router, usePage } from '@inertiajs/react';
import { Truck } from 'lucide-react';
import { useState } from 'react';

import FlashMessage from '@/components/flash-message';
import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type Status = 'assigned' | 'in_transit' | 'delivered' | 'returned';
type StatusFilter = 'all' | Status;

type Shipment = {
    id: number;
    code: string;
    company: string | null;
    recipient: string | null;
    address: string | null;
    contact: string | null;
    size: string;
    cargo_type: string;
    status: Status;
};

type PageProps = {
    shipments: Paginated<Shipment>;
    filters: { search: string; status: StatusFilter };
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
    assigned: 'Asignado',
    in_transit: 'En camino',
    delivered: 'Entregado',
    returned: 'Devuelto',
};

const statusClass: Record<Status, string> = {
    assigned: 'text-blue-700 dark:text-blue-400',
    in_transit: 'text-blue-700 dark:text-blue-400',
    delivered: 'text-green-700 dark:text-green-400',
    returned: 'text-muted-foreground',
};

function StartShipmentDialog({ shipment }: { shipment: Shipment }) {
    const [open, setOpen] = useState(false);
    const [processing, setProcessing] = useState(false);

    function confirm() {
        router.patch(
            `/assigned-shipments/${shipment.id}`,
            {},
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => {
                    setProcessing(false);
                    setOpen(false);
                },
            },
        );
    }

    return (
        <Dialog open={open} onOpenChange={(next) => !processing && setOpen(next)}>
            <DialogTrigger asChild>
                <Button type="button" size="sm" variant="outline" aria-label={`Salir a entregar ${shipment.code}`}>
                    <Truck aria-hidden="true" />
                    Salir a entregar
                </Button>
            </DialogTrigger>

            <DialogContent className="w-[calc(100%-2rem)] rounded-xl">
                <DialogHeader>
                    <DialogTitle>Salir a entregar {shipment.code}</DialogTitle>
                    <DialogDescription>
                        El envío pasará a En camino y la empresa y el gerente podrán ver su avance.
                    </DialogDescription>
                </DialogHeader>

                <DialogFooter className="gap-2 sm:space-x-0">
                    <DialogClose asChild>
                        <Button type="button" variant="outline" disabled={processing}>
                            Cancelar
                        </Button>
                    </DialogClose>

                    <Button
                        type="button"
                        className="bg-brand text-white hover:bg-brand-dark"
                        onClick={confirm}
                        disabled={processing}
                    >
                        {processing ? 'Guardando…' : 'Confirmar salida'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function AssignedShipmentsIndex() {
    const { shipments, filters, flash, auth } = usePage<PageProps>().props;
    const permissions = auth.user?.permissions ?? [];
    const canStart = permissions.includes('shipments.update_status');
    const { search, setSearch, status, setStatus, hasFilters } = useListFilters<StatusFilter>('/assigned-shipments', filters);

    return (
        <AppLayout breadcrumbs={[{ title: 'Mis envíos', href: '/assigned-shipments' }]}>
            <Head title="Mis envíos" />

            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader
                    eyebrow="Transportista"
                    title="Mis envíos"
                    description="Consulta los envíos que tienes asignados y avisa cuando salgas a entregarlos."
                />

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
                            placeholder="Código, empresa o destinatario"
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
                                <SelectItem value="assigned">Asignados</SelectItem>
                                <SelectItem value="in_transit">En camino</SelectItem>
                                <SelectItem value="delivered">Entregados</SelectItem>
                                <SelectItem value="returned">Devueltos</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Tabla */}
                <div className="rounded-xl border bg-card">
                    <h2 className="px-5 py-4 text-sm font-semibold">Envíos asignados</h2>

                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Envío</th>
                                    <th>Empresa</th>
                                    <th>Destinatario</th>
                                    <th>Paquete</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>
                                {shipments.data.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="empty">
                                            {hasFilters
                                                ? 'No se encontraron envíos con esos filtros.'
                                                : 'Aún no tienes envíos asignados.'}
                                        </td>
                                    </tr>
                                )}

                                {shipments.data.map((s) => (
                                    <tr key={s.id}>
                                        {/* Envío */}
                                        <td className="font-semibold whitespace-nowrap">{s.code}</td>

                                        {/* Empresa */}
                                        <td>{s.company ?? '—'}</td>

                                        {/* Destinatario */}
                                        <td>
                                            <div className="font-medium">{s.recipient ?? '—'}</div>
                                            <div className="text-xs text-muted-foreground">{s.address}</div>
                                            <div className="text-xs text-muted-foreground">{s.contact}</div>
                                        </td>

                                        {/* Paquete */}
                                        <td>
                                            <div>{sizeLabel[s.size] ?? s.size}</div>
                                            <div className="text-xs text-muted-foreground">
                                                {cargoLabel[s.cargo_type] ?? s.cargo_type}
                                            </div>
                                        </td>

                                        {/* Estado */}
                                        <td>
                                            <Badge variant="outline" className={statusClass[s.status]}>
                                                {statusLabel[s.status] ?? s.status}
                                            </Badge>
                                        </td>

                                        {/* Acciones */}
                                        <td>
                                            {s.status === 'assigned' && canStart ? <StartShipmentDialog shipment={s} /> : '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <Pagination page={shipments} />
                </div>
            </div>
        </AppLayout>
    );
}