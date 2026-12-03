import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Check, Circle, Upload } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import type { FormEvent } from 'react';

import FlashMessage from '@/components/flash-message';
import PageHeader from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';

type ProofType = 'photo' | 'signature';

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

const proofTypes: { value: ProofType; label: string }[] = [
    { value: 'photo', label: 'Foto del paquete' },
    { value: 'signature', label: 'Firma' },
];

const proofText: Record<ProofType, { title: string; cta: string; done: string; pending: string }> = {
    photo: {
        title: 'Foto de la entrega',
        cta: 'Toca para tomar o subir una foto',
        done: 'Foto de la entrega adjunta',
        pending: 'Adjunta la foto para continuar',
    },
    signature: {
        title: 'Firma de quien recibe',
        cta: 'Toca para subir la imagen de la firma',
        done: 'Firma adjunta',
        pending: 'Adjunta la firma para continuar',
    },
};

const inputClass =
    'h-11 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:h-10';

function Required() {
    return <span className="text-red-600 dark:text-red-400"> *</span>;
}

function FieldError({ message }: { message?: string }) {
    return message ? <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{message}</p> : null;
}

function SummaryItem({ label, value }: { label: string; value: string | null }) {
    return (
        <div>
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="text-sm font-semibold break-words">{value || '—'}</dd>
        </div>
    );
}

export default function DeliverShipment() {
    const { shipment, flash } = usePage<PageProps>().props;

    const { data, setData, post, processing, errors, clearErrors } = useForm<{
        type: ProofType;
        received_by: string;
        description: string;
        file: File | null;
    }>({
        type: 'photo',
        received_by: shipment.recipient ?? '',
        description: '',
        file: null,
    });

    const text = proofText[data.type];
    const hasProof = data.file !== null;
    const hasReceiver = data.received_by.trim() !== '';
    const canSubmit = hasProof && hasReceiver && !processing;

    const hint = !hasProof ? text.pending : !hasReceiver ? 'Indica quién recibe' : null;

    // Vista previa de la imagen seleccionada
    const preview = useMemo(() => (data.file ? URL.createObjectURL(data.file) : null), [data.file]);

    useEffect(() => {
        return () => {
            if (preview) URL.revokeObjectURL(preview);
        };
    }, [preview]);

    function changeType(type: ProofType) {
        if (type === data.type) return;
        setData((prev) => ({ ...prev, type, file: null }));
        clearErrors('file');
    }

    function submit(e: FormEvent) {
        e.preventDefault();
        if (!canSubmit) return;

        post(`/assigned-shipments/${shipment.id}/deliver`, {
            forceFormData: true,
            preserveScroll: true,
        });
    }

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Mis envíos', href: '/assigned-shipments' },
                { title: 'Registrar entrega', href: `/assigned-shipments/${shipment.id}/deliver` },
            ]}
        >
            <Head title="Registrar entrega" />

            <div className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8">
                <PageHeader
                    eyebrow="Transportista"
                    title="Registrar entrega"
                    description="Adjunta la prueba y confirma. El envío pasará a Entregado."
                />

                <FlashMessage message={flash?.error} type="error" />

                {/* En escritorio: formulario a la izquierda (ocupa 2 filas) y tarjetas a la derecha.
                    En móvil: se apilan en el orden del código (envío, formulario, checklist). */}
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
                        <div className="grid gap-6">
                            {/* 1. Tipo de prueba */}
                            <div>
                                <p id="type-label" className="mb-2 text-sm font-semibold">
                                    1. Tipo de prueba
                                    <Required />
                                </p>

                                <div role="radiogroup" aria-labelledby="type-label" className="grid grid-cols-2 gap-2 sm:gap-3">
                                    {proofTypes.map((t) => {
                                        const active = data.type === t.value;

                                        return (
                                            <button
                                                key={t.value}
                                                type="button"
                                                role="radio"
                                                aria-checked={active}
                                                onClick={() => changeType(t.value)}
                                                className={`min-h-12 rounded-lg border px-2 text-center text-sm transition-colors sm:min-h-14 ${
                                                    active
                                                        ? 'border-brand bg-brand/10 ring-brand font-semibold ring-1'
                                                        : 'hover:bg-muted/50'
                                                }`}
                                            >
                                                {t.label}
                                            </button>
                                        );
                                    })}
                                </div>
                                <FieldError message={errors.type} />
                            </div>

                            {/* 2. Foto o firma */}
                            <div>
                                <p className="mb-2 text-sm font-semibold">
                                    2. {text.title}
                                    <Required />
                                </p>

                                <label
                                    htmlFor="file"
                                    className="focus-within:ring-brand/40 hover:bg-muted/40 flex min-h-40 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed p-4 text-center transition-colors focus-within:ring-2 sm:min-h-52"
                                >
                                    {preview ? (
                                        <>
                                            <img
                                                src={preview}
                                                alt="Vista previa de la prueba de entrega"
                                                className="max-h-52 w-full rounded-lg object-contain"
                                            />
                                            <span className="text-muted-foreground mt-2 max-w-full truncate text-xs">
                                                {data.file?.name} · Toca para cambiar
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <Upload className="text-brand mb-1 size-7" aria-hidden="true" />
                                            <span className="text-sm font-semibold">{text.cta}</span>
                                            <span className="text-muted-foreground text-sm">JPG o PNG, máximo 4 MB</span>
                                        </>
                                    )}

                                    <input
                                        key={data.type}
                                        id="file"
                                        type="file"
                                        accept="image/png,image/jpeg"
                                        capture={data.type === 'photo' ? 'environment' : undefined}
                                        onChange={(e) => setData('file', e.target.files?.[0] ?? null)}
                                        className="sr-only"
                                    />
                                </label>

                                <FieldError message={errors.file} />
                            </div>

                            {/* 3. Persona que recibe */}
                            <div>
                                <label htmlFor="received_by" className="mb-2 block text-sm font-semibold">
                                    3. Persona que recibe
                                    <Required />
                                </label>
                                <input
                                    id="received_by"
                                    value={data.received_by}
                                    onChange={(e) => setData('received_by', e.target.value)}
                                    placeholder="Nombre de quien recibe"
                                    className={inputClass}
                                />
                                <FieldError message={errors.received_by} />
                            </div>

                            {/* Observaciones */}
                            <div>
                                <label htmlFor="description" className="mb-2 block text-sm font-semibold">
                                    Observaciones <span className="text-muted-foreground font-normal">(opcional)</span>
                                </label>
                                <textarea
                                    id="description"
                                    rows={3}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="Ej. Se dejó con el portero"
                                    className="focus-visible:ring-brand/40 bg-background w-full rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2"
                                />
                                <FieldError message={errors.description} />
                            </div>
                        </div>

                        {/* Acciones */}
                        <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
                            <Link
                                href="/assigned-shipments"
                                className="inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm font-semibold sm:h-10"
                            >
                                Cancelar
                            </Link>

                            <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center">
                                {hint && <p className="text-muted-foreground text-center text-sm sm:text-right">{hint}</p>}

                                <button
                                    type="submit"
                                    disabled={!canSubmit}
                                    className="bg-brand hover:bg-brand-dark h-11 rounded-md px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:h-10"
                                >
                                    {processing ? 'Guardando…' : 'Confirmar entrega'}
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* Antes de confirmar */}
                    <section className="bg-card rounded-xl border p-5 lg:col-start-2 lg:row-start-2">
                        <h2 className="text-sm font-semibold">Antes de confirmar</h2>

                        <ul className="mt-3 grid gap-2 text-sm">
                            <li className="text-brand dark:text-brand-light flex items-center gap-2">
                                <Check className="size-4 shrink-0" aria-hidden="true" />
                                El envío está En camino
                            </li>
                            <li className="text-brand dark:text-brand-light flex items-center gap-2">
                                <Check className="size-4 shrink-0" aria-hidden="true" />
                                Está asignado a tu cuenta
                            </li>
                            <li
                                className={`flex items-center gap-2 ${
                                    hasProof ? 'text-brand dark:text-brand-light' : 'text-muted-foreground'
                                }`}
                            >
                                {hasProof ? (
                                    <Check className="size-4 shrink-0" aria-hidden="true" />
                                ) : (
                                    <Circle className="size-4 shrink-0" aria-hidden="true" />
                                )}
                                {text.done}
                            </li>
                        </ul>

                        <p className="text-muted-foreground mt-4 text-sm">Se guardará la fecha y hora al confirmar.</p>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}