import { Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';

import PageHeader from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';

type Delivery = {
    id: number;
    code: string;
    delivered_at: string | null;
    recipient: string | null;
    received_by: string | null;
    proof_type: 'photo' | 'signature' | null;
    description: string | null;
    file_url: string | null;
    status: 'delivered';
};

type PageProps = {
    delivery: Delivery;
    transporter: { name: string; zone: string | null };
};

const proofTypeLabel: Record<string, string> = {
    photo: 'Foto del paquete',
    signature: 'Firma',
};

function formatDateTime(value: string | null) {
    return value ? new Intl.DateTimeFormat('es-SV', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
}

export default function DeliveryShow() {
    const { delivery, transporter } = usePage<PageProps>().props;
    const [imageFailed, setImageFailed] = useState(false);

    const proofLabel = delivery.proof_type ? (proofTypeLabel[delivery.proof_type] ?? delivery.proof_type) : '—';

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Entregas', href: '/deliveries' },
                { title: delivery.code, href: `/deliveries/${delivery.id}` },
            ]}
        >
            <Head title="Detalle de entrega" />

            <div className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8">
                <PageHeader eyebrow="Transportista" title="Detalle de entrega" description={`Entrega registrada por ${transporter.name}.`}>
                    <div className="text-right text-sm">
                        <p className="font-semibold">{transporter.name}</p>
                        <p className="text-muted-foreground text-xs">Transportista{transporter.zone ? ` · ${transporter.zone}` : ''}</p>
                    </div>
                </PageHeader>

                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <p className="font-semibold">Entrega completada</p>
                    <p className="mt-1 text-sm">
                        {delivery.code} · {formatDateTime(delivery.delivered_at)}
                    </p>
                </div>

                <section className="bg-card rounded-xl border p-5 sm:p-7" aria-label="Datos de la entrega">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight">{delivery.code}</h2>
                            <p className="mt-3 text-lg font-semibold">{delivery.recipient ?? '—'}</p>
                        </div>
                        <Badge variant="outline" className="border-green-500/40 text-green-700 dark:text-green-300">
                            Entregado
                        </Badge>
                    </div>

                    <dl className="mt-6 grid gap-5 border-t pt-5 sm:grid-cols-2">
                        <div>
                            <dt className="text-muted-foreground text-xs font-medium">Fecha y hora de entrega</dt>
                            <dd className="mt-1 font-medium tabular-nums">{formatDateTime(delivery.delivered_at)}</dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground text-xs font-medium">Estado</dt>
                            <dd className="mt-1 font-medium">Entregado</dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground text-xs font-medium">Persona que recibió</dt>
                            <dd className="mt-1 font-medium break-words">{delivery.received_by ?? '—'}</dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground text-xs font-medium">Tipo de prueba</dt>
                            <dd className="mt-1 font-medium">{proofLabel}</dd>
                        </div>
                        <div className="sm:col-span-2">
                            <dt className="text-muted-foreground text-xs font-medium">Observaciones</dt>
                            <dd className="mt-1 font-medium break-words">{delivery.description || '—'}</dd>
                        </div>
                    </dl>
                </section>

                {/* Prueba de entrega */}
                <section className="bg-card rounded-xl border p-5 sm:p-7" aria-label="Prueba de entrega">
                    <h2 className="text-sm font-semibold">Prueba de entrega</h2>

                    {delivery.file_url && !imageFailed ? (
                        <a
                            href={delivery.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-4 block overflow-hidden rounded-lg border bg-muted/30"
                            aria-label="Abrir la prueba de entrega en tamaño completo"
                        >
                            <img
                                src={delivery.file_url}
                                alt={`${proofLabel} de la entrega ${delivery.code}`}
                                loading="lazy"
                                onError={() => setImageFailed(true)}
                                className="mx-auto max-h-96 w-full object-contain"
                            />
                        </a>
                    ) : (
                        <p className="text-muted-foreground mt-4 text-sm">
                            {delivery.file_url ? 'No se pudo cargar la imagen de la prueba.' : 'Esta entrega no tiene una imagen asociada.'}
                        </p>
                    )}

                    {delivery.file_url && !imageFailed && (
                        <p className="text-muted-foreground mt-2 text-xs">Toca la imagen para verla en tamaño completo.</p>
                    )}
                </section>

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    <Button asChild className="bg-brand hover:bg-brand-dark text-white">
                        <Link href="/deliveries">Volver a mis entregas</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link href="/assigned-shipments">Ver asignaciones</Link>
                    </Button>
                </div>
            </div>
        </AppLayout>
    );
}