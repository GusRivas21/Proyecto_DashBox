import { Head, useForm, usePage } from '@inertiajs/react';
import { Undo2 } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';

import FlashMessage from '@/components/flash-message';
import InputError from '@/components/input-error';
import Pagination from '@/components/pagination';
import DataTable, { type Column } from '@/components/ui/data-table';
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
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

const statusLabels = {
    registered: 'Pendiente',
    assigned: 'Asignado',
    in_transit: 'En camino',
    delivered: 'Entregado',
    returned: 'Devuelto',
    cancelled: 'Cancelado',
};

type Shipment = {
    id: number;
    company: string | null;
    recipient: string | null;
    status: keyof typeof statusLabels;
    can_return: boolean;
    reason: string | null;
};

type PageProps = {
    shipments: Paginated<Shipment>;
    zone: string | null;
    flash?: { success?: string | null };
    errors?: { shipment_id?: string };
};

const shipmentCode = (id: number) => `DB-${String(id).padStart(4, '0')}`;

function ReturnShipmentDialog({ shipment }: { shipment: Shipment }) {
    const [open, setOpen] = useState(false);
    const reasonId = useId();
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({ shipment_id: shipment.id, reason: '' });
    const code = shipmentCode(shipment.id);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        post('/returns', {
            preserveScroll: true,
            onSuccess: () => setOpen(false),
        });
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (processing) return;
                setOpen(next);
                if (!next) {
                    reset('reason');
                    clearErrors();
                }
            }}
        >
            <DialogTrigger asChild>
                <Button type="button" size="sm" variant="outline" aria-label={`Registrar devolución de ${code}`}>
                    <Undo2 aria-hidden="true" />
                    Registrar devolución
                </Button>
            </DialogTrigger>
            <DialogContent className="w-[calc(100%-2rem)] rounded-xl">
                <DialogHeader>
                    <DialogTitle>Registrar devolución de {code}</DialogTitle>
                    <DialogDescription>El envío se marcará como Devuelto y quedará registrado el motivo.</DialogDescription>
                </DialogHeader>
                <form className="space-y-4" onSubmit={submit}>
                    <div className="grid gap-2">
                        <Label htmlFor={reasonId}>Motivo de la devolución</Label>
                        <textarea
                            id={reasonId}
                            value={data.reason}
                            onChange={(event) => setData('reason', event.target.value)}
                            required
                            maxLength={255}
                            rows={4}
                            disabled={processing}
                            placeholder="Ej. El destinatario rechazó la entrega"
                            aria-invalid={Boolean(errors.reason)}
                            aria-describedby={errors.reason ? `${reasonId}-error` : undefined}
                            className="border-input bg-background focus-visible:ring-ring aria-invalid:border-destructive w-full resize-y rounded-md border px-3 py-2 text-base outline-hidden focus-visible:ring-2 md:text-sm"
                        />
                        <InputError id={`${reasonId}-error`} role="alert" message={errors.reason} />
                        <InputError role="alert" message={errors.shipment_id} />
                    </div>
                    <DialogFooter className="gap-2 sm:space-x-0">
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={processing}>
                                Cancelar
                            </Button>
                        </DialogClose>
                        <Button type="submit" className="bg-brand hover:bg-brand-dark text-white" disabled={processing}>
                            {processing ? 'Guardando…' : 'Confirmar devolución'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function ShipmentReturnsIndex() {
    const { shipments, zone, flash, errors } = usePage<PageProps>().props;

    const columns: Column<Shipment>[] = [
        {
            key: 'code',
            header: 'Envío',
            render: (s) => <div className="font-semibold whitespace-nowrap">{shipmentCode(s.id)}</div>,
        },
        {
            key: 'company',
            header: 'Empresa',
            render: (s) => s.company ?? '—',
        },
        {
            key: 'recipient',
            header: 'Destinatario',
            render: (s) => s.recipient ?? '—',
        },
        {
            key: 'status',
            header: 'Estado',
            render: (s) => (
                <Badge
                    variant="outline"
                    className={
                        s.status === 'returned'
                            ? 'border-violet-500/40 text-violet-700 dark:text-violet-300'
                            : 'border-blue-500/40 text-blue-700 dark:text-blue-300'
                    }
                >
                    {statusLabels[s.status]}
                </Badge>
            ),
        },
        {
            key: 'reason',
            header: 'Motivo',
            render: (s) => <span className="text-muted-foreground max-w-64 wrap-anywhere">{s.reason ?? '—'}</span>,
        },
        {
            key: 'actions',
            header: 'Acción',
            headerClassName: 'w-24',
            render: (s) => (s.can_return ? <ReturnShipmentDialog shipment={s} /> : '—'),
        },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'Devoluciones', href: '/returns' }]}>
            <Head title="Devoluciones" />

            <div className="flex flex-col gap-10 p-6 lg:gap-12 lg:p-10">
                {/* Encabezado */}
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
                            <span className="size-1.5 rounded-full bg-primary" />
                            {zone ? `Zona ${zone}` : 'Mi zona'}
                        </p>
                        <h1 className="text-4xl font-bold tracking-tight">
                            Devoluciones<span className="text-primary">.</span>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Registra devoluciones y consulta los motivos de los envíos devueltos en tu zona.
                        </p>
                    </div>
                </header>

                <FlashMessage message={flash?.success} type="success" />
                <InputError
                    role="alert"
                    message={errors?.shipment_id}
                    className="border-destructive/30 bg-destructive/5 rounded-md border px-4 py-3"
                />

                {/* Directorio */}
                <section aria-labelledby="return-shipments-heading" className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <div className="space-y-1 px-6 pt-8">
                        <div className="flex items-center gap-2">
                            <h2 id="return-shipments-heading" className="text-base font-semibold">
                                Envíos de tu zona
                            </h2>
                            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                {shipments.total}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Consulta y gestiona las devoluciones de envíos.
                        </p>
                    </div>

                    {/* Tabla */}
                    <DataTable
                        data={shipments.data}
                        columns={columns}
                        keyExtractor={(s) => s.id}
                        emptyMessage="No hay envíos disponibles para devolver ni devoluciones registradas en tu zona."
                        className="rounded-none border-0 pt-6"
                    />

                    {/* Pie */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-xs text-muted-foreground">
                        <span>
                            Mostrando <strong className="text-foreground">{shipments.data.length}</strong> de{' '}
                            <strong className="text-foreground">{shipments.total}</strong> {shipments.total === 1 ? 'envío' : 'envíos'}
                        </span>
                        <Pagination page={shipments} />
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
