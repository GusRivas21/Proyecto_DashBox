import { Head, router, usePage } from '@inertiajs/react';
import { PackageCheck, Truck } from 'lucide-react';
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
    delivered_at: string | null;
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
                    <DialogDescription>El envío pasará a En camino y la empresa y el gerente podrán ver su avance.</DialogDescription>
                </DialogHeader>

                <DialogFooter className="gap-2 sm:space-x-0">
                    <DialogClose asChild>
                        <Button type="button" variant="outline" disabled={processing}>
                            Cancelar
                        </Button>
                    </DialogClose>

                    <Button type="button" className="bg-brand hover:bg-brand-dark text-white" onClick={confirm} disabled={processing}>
                        {processing ? 'Guardando…' : 'Confirmar salida'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function DeliverShipmentDialog({ shipment }: { shipment: Shipment }) {
    const [open, setOpen] = useState(false);
    const [processing, setProcessing] = useState(false);

    function confirm() {
        router.patch(
            `/assigned-shipments/${shipment.id}/deliver`,
            {},
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onSuccess: () => setOpen(false),
                onFinish: () => setProcessing(false),
            },
        );
    }

    return (
        <Dialog open={open} onOpenChange={(next) => !processing && setOpen(next)}>
            <DialogTrigger asChild>
                <Button type="button" size="sm" variant="outline" aria-label={`Registrar entrega de ${shipment.code}`}>
                    <PackageCheck aria-hidden="true" />
                    Registrar entrega
                </Button>
            </DialogTrigger>

            <DialogContent className="w-[calc(100%-2rem)] rounded-xl">
                <DialogHeader>
                    <DialogTitle>Registrar entrega de {shipment.code}</DialogTitle>
                    <DialogDescription>El envío se marcará como Entregado y se guardará la fecha y hora de esta operación.</DialogDescription>
                </DialogHeader>

                <DialogFooter className="gap-2 sm:space-x-0">
                    <DialogClose asChild>
                        <Button type="button" variant="outline" disabled={processing}>
                            Cancelar
                        </Button>
                    </DialogClose>
                    <Button type="button" className="bg-brand hover:bg-brand-dark text-white" onClick={confirm} disabled={processing}>
                        {processing ? 'Guardando…' : 'Confirmar entrega'}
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
                    description="Consulta tus envíos, registra las salidas y revisa las entregas realizadas."
                />

                <FlashMessage message={flash?.success} type="success" />

                <FlashMessage message={flash?.error} type="error" />

                {/* Filtros */}
                <div className="flex flex-wrap items-start gap-4">
                    <div className="grid w-full gap-1.5 sm:w-64">
                        <Label htmlFor="search" className="text-xs">
                            Buscar envío
                        </Label>
                        <Input id="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Código, empresa o destinatario" />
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
                <div className="bg-card rounded-xl border">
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
                                    <th>Fecha de entrega</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>
                                {shipments.data.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="empty">
                                            {hasFilters ? 'No se encontraron envíos con esos filtros.' : 'Aún no tienes envíos asignados.'}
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
                                            <div className="text-muted-foreground text-xs">{s.address}</div>
                                            <div className="text-muted-foreground text-xs">{s.contact}</div>
                                        </td>

                                        {/* Paquete */}
                                        <td>
                                            <div>{sizeLabel[s.size] ?? s.size}</div>
                                            <div className="text-muted-foreground text-xs">{cargoLabel[s.cargo_type] ?? s.cargo_type}</div>
                                        </td>

                                        {/* Estado */}
                                        <td>
                                            <Badge variant="outline" className={statusClass[s.status]}>
                                                {statusLabel[s.status] ?? s.status}
                                            </Badge>
                                        </td>

                                        <td className="text-muted-foreground text-sm whitespace-nowrap">
                                            {s.delivered_at
                                                ? new Intl.DateTimeFormat('es-SV', {
                                                      dateStyle: 'medium',
                                                      timeStyle: 'short',
                                                  }).format(new Date(s.delivered_at))
                                                : '—'}
                                        </td>

                                        {/* Acciones */}
                                        <td>
                                            <div className="flex flex-wrap gap-2">
                                                {s.status === 'assigned' && canStart && <StartShipmentDialog shipment={s} />}
                                                {['assigned', 'in_transit'].includes(s.status) && canStart && <DeliverShipmentDialog shipment={s} />}
                                                {s.status === 'delivered' && !s.delivered_at ? 'Entregado' : null}
                                                {s.status !== 'assigned' && s.status !== 'in_transit' && s.status !== 'delivered' ? '—' : null}
                                            </div>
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
