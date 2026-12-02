import { Head, Link, usePage } from '@inertiajs/react';

import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type Delivery = {
    id: number;
    code: string;
    recipient: string | null;
    delivered_at: string | null;
    status: 'delivered';
};

type PageProps = {
    deliveries: Paginated<Delivery>;
    transporter: { name: string; zone: string | null };
};

function formatDateTime(value: string | null) {
    return value ? new Intl.DateTimeFormat('es-SV', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
}

export default function DeliveriesIndex() {
    const { deliveries, transporter } = usePage<PageProps>().props;

    return (
        <AppLayout breadcrumbs={[{ title: 'Entregas', href: '/deliveries' }]}>
            <Head title="Mis entregas registradas" />

            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader
                    eyebrow="Transportista"
                    title="Mis entregas registradas"
                    description={`Consulta las entregas realizadas por ${transporter.name}.`}
                >
                    <div className="text-right text-sm">
                        <p className="font-semibold">{transporter.name}</p>
                        <p className="text-muted-foreground text-xs">Transportista{transporter.zone ? ` · ${transporter.zone}` : ''}</p>
                    </div>
                </PageHeader>

                <section aria-label="Historial de entregas" className="bg-card overflow-hidden rounded-xl border">
                    <h2 className="px-5 py-4 text-sm font-semibold">Entregas registradas</h2>

                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th scope="col">Envío</th>
                                    <th scope="col">Destinatario</th>
                                    <th scope="col">Fecha y hora de entrega</th>
                                    <th scope="col">Estado</th>
                                    <th scope="col">Detalle</th>
                                </tr>
                            </thead>
                            <tbody>
                                {deliveries.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="empty">
                                            Aún no tienes entregas registradas.
                                        </td>
                                    </tr>
                                ) : (
                                    deliveries.data.map((delivery) => (
                                        <tr key={delivery.id}>
                                            <td className="font-semibold whitespace-nowrap">{delivery.code}</td>
                                            <td>{delivery.recipient ?? '—'}</td>
                                            <td className="whitespace-nowrap tabular-nums">{formatDateTime(delivery.delivered_at)}</td>
                                            <td>
                                                <Badge variant="outline" className="border-green-500/40 text-green-700 dark:text-green-300">
                                                    Entregado
                                                </Badge>
                                            </td>
                                            <td>
                                                <Link href={`/deliveries/${delivery.id}`} className="text-brand text-sm font-medium hover:underline">
                                                    Ver detalle
                                                </Link>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {deliveries.data.length > 0 && <Pagination page={deliveries} />}
                </section>
            </div>
        </AppLayout>
    );
}
