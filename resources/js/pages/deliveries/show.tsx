import { Head, Link, usePage } from '@inertiajs/react';

import PageHeader from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';

type Delivery = {
    id: number;
    code: string;
    delivered_at: string | null;
    recipient: string | null;
    status: 'delivered';
};

type PageProps = {
    delivery: Delivery;
    transporter: { name: string; zone: string | null };
};

function formatDateTime(value: string | null) {
    return value ? new Intl.DateTimeFormat('es-SV', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
}

export default function DeliveryShow() {
    const { delivery, transporter } = usePage<PageProps>().props;

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Entregas', href: '/deliveries' },
                { title: delivery.code, href: `/deliveries/${delivery.id}` },
            ]}
        >
            <Head title="Detalle de entrega" />

            <div className="flex flex-col gap-6 p-6 lg:p-8">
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
                    </dl>
                </section>

                <div className="flex flex-wrap gap-3">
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
