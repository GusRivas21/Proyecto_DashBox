import { Head, Link, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';

import FlashMessage from '@/components/flash-message';
import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';

type Shipment = {
    id: number;
    code: string;
    company: string | null;
    recipient: string | null;
    address: string | null;
    contact: string | null;
};

type PageProps = {
    shipment: Shipment;
    flash?: {
        success?: string | null;
        error?: string | null;
    };
};

const MIN_REASON = 10;
const MAX_REASON = 255;

function SummaryItem({ label, value }: { label: string; value: string | null }) {
    return (
        <div>
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="text-sm font-semibold break-words">{value || '—'}</dd>
        </div>
    );
}

export default function RequestReturn() {
    const { shipment, flash } = usePage<PageProps>().props;

    const { data, setData, post, processing, errors } = useForm({ reason: '' });

    const length = data.reason.trim().length;
    const canSubmit = length >= MIN_REASON && !processing;

    function submit(e: FormEvent) {
        e.preventDefault();
        if (!canSubmit) return;

        post(`/assigned-shipments/${shipment.id}/return`, { preserveScroll: true });
    }

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Mis envíos', href: '/assigned-shipments' },
                { title: 'Solicitar devolución', href: `/assigned-shipments/${shipment.id}/return` },
            ]}
        >
            <Head title="Solicitar devolución" />

            <div className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8">
                <PageHeader
                    eyebrow="Transportista"
                    title="Solicitar devolución"
                    description="Indica por qué no se pudo entregar el envío. El gerente revisará la solicitud."
                />

                <FlashMessage message={flash?.error} type="error" />

                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                    {/* Resumen del envío */}
                    <section className="bg-card rounded-xl border p-5 lg:col-start-2 lg:row-start-1">
                        <div className="flex items-start justify-between gap-3">
                            <h2 className="font-mono text-2xl font-bold">{shipment.code}</h2>
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium whitespace-nowrap text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
                                En camino
                            </span>
                        </div>

                        <dl className="mt-5 grid gap-3">
                            <SummaryItem label="Origen" value={shipment.company} />
                            <SummaryItem label="Destinatario" value={shipment.recipient} />
                            <SummaryItem label="Dirección" value={shipment.address} />
                            <SummaryItem label="Teléfono" value={shipment.contact} />
                        </dl>
                    </section>

                    {/* Formulario */}
                    <form
                        onSubmit={submit}
                        className="bg-card rounded-xl border p-5 sm:p-6 lg:col-start-1 lg:row-span-2 lg:row-start-1"
                    >
                        <label htmlFor="reason" className="mb-2 block text-sm font-semibold">
                            Motivo de la devolución <span className="text-red-600 dark:text-red-400">*</span>
                        </label>

                        <textarea
                            id="reason"
                            rows={6}
                            maxLength={MAX_REASON}
                            value={data.reason}
                            onChange={(e) => setData('reason', e.target.value)}
                            placeholder="Ej. El destinatario no se encontraba y nadie recibió el paquete"
                            aria-describedby="reason-help"
                            className="focus-visible:ring-brand/40 bg-background w-full rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2"
                        />

                        <div id="reason-help" className="mt-1.5 flex items-start justify-between gap-3 text-xs">
                            <p className="text-red-600 dark:text-red-400">{errors.reason}</p>
                            <p className="text-muted-foreground ml-auto whitespace-nowrap tabular-nums">
                                {length}/{MAX_REASON}
                            </p>
                        </div>

                        <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
                            <Link
                                href="/assigned-shipments"
                                className="inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm font-semibold sm:h-10"
                            >
                                Cancelar
                            </Link>

                            <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center">
                                {length < MIN_REASON && (
                                    <p className="text-muted-foreground text-center text-sm sm:text-right">
                                        Escribe al menos {MIN_REASON} caracteres
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    disabled={!canSubmit}
                                    className="bg-brand hover:bg-brand-dark h-11 rounded-md px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:h-10"
                                >
                                    {processing ? 'Enviando…' : 'Enviar solicitud'}
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* Qué pasa después */}
                    <section className="bg-card rounded-xl border p-5 lg:col-start-2 lg:row-start-2">
                        <h2 className="text-sm font-semibold">¿Qué pasa después?</h2>

                        <ul className="text-muted-foreground mt-3 grid gap-2 text-sm">
                            <li>El gerente revisará tu solicitud y la aprobará o la rechazará.</li>
                            <li>Mientras esté en revisión no podrás registrar la entrega de este envío.</li>
                            <li>Si la rechaza, podrás entregarlo con normalidad.</li>
                        </ul>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}