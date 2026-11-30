import { Head, Link, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';

import FlashMessage from '@/components/flash-message';
import InputError from '@/components/input-error';
import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type Shipment = {
    id: number;
    code: string;
    company: string | null;
    zone: string | null;
    recipient_id: number;
    address: string | null;
    status: string;
    version: string;
};

const fieldLabels: Record<string, string> = {
    recipient: 'Destinatario',
    address: 'Dirección de entrega',
    status: 'Estado',
};

type AuditEntry = {
    id: number;
    user: string | null;
    logged_at: string | null;
    description: string;
    changes: Record<string, { before: string | null; after: string | null }> | null;
};

const auditDate = new Intl.DateTimeFormat('es-SV', { dateStyle: 'medium', timeStyle: 'short' });

export default function EditEmergencyShipment({
    shipment,
    recipients,
    allowedStatuses,
    statuses,
    audit,
}: {
    shipment: Shipment;
    recipients: { id: number; name: string; address: string }[];
    allowedStatuses: string[];
    statuses: Record<string, string>;
    audit: Paginated<AuditEntry>;
}) {
    const { flash } = usePage<{ flash?: { success?: string | null; error?: string | null } }>().props;
    const { data, setData, patch, processing, errors, isDirty } = useForm({
        recipient_id: String(shipment.recipient_id),
        address: shipment.address ?? '',
        status: shipment.status,
        version: shipment.version,
    });
    const path = `/emergency/${shipment.id}`;

    function changeRecipient(id: string) {
        const recipient = recipients.find((item) => String(item.id) === id);
        if (recipient) {
            const address = id === String(shipment.recipient_id) ? (shipment.address ?? recipient.address) : recipient.address;
            setData({ ...data, recipient_id: id, address });
        }
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        patch(path, { preserveScroll: true, preserveState: 'errors' });
    }

    const auditValue = (field: string, value: string | null) => {
        if (value === null) return '—';
        return field === 'status' ? (statuses[value] ?? value) : value;
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Edición de emergencia', href: '/emergency' },
                { title: shipment.code, href: `${path}/edit` },
            ]}
        >
            <Head title={`Corregir envío ${shipment.code}`} />
            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader
                    eyebrow={shipment.zone ? `Zona ${shipment.zone}` : 'Edición de emergencia'}
                    title={`Corregir envío ${shipment.code}`}
                    description={shipment.company ?? 'Empresa sin nombre'}
                />
                <FlashMessage message={flash?.success} />
                <FlashMessage type="error" message={flash?.error} />
                <form onSubmit={submit} className="bg-card max-w-3xl space-y-5 rounded-xl border p-5 sm:p-6">
                    {errors.version && (
                        <div className="border-destructive/30 bg-destructive/5 rounded-md border p-3">
                            <InputError role="alert" message={errors.version} />
                            <Link href={`${path}/edit`} className="mt-2 inline-block text-sm underline">
                                Recargar datos
                            </Link>
                        </div>
                    )}
                    <div className="grid gap-2">
                        <Label htmlFor="emergency-recipient">Destinatario</Label>
                        <select
                            id="emergency-recipient"
                            value={data.recipient_id}
                            onChange={(event) => changeRecipient(event.target.value)}
                            className="form-select dark:[color-scheme:dark]"
                            required
                            aria-invalid={Boolean(errors.recipient_id)}
                            aria-describedby={errors.recipient_id ? 'emergency-recipient-error' : undefined}
                        >
                            {!recipients.some((recipient) => String(recipient.id) === data.recipient_id) && (
                                <option value={data.recipient_id}>Selecciona un destinatario</option>
                            )}
                            {recipients.map((recipient) => (
                                <option key={recipient.id} value={recipient.id}>
                                    {recipient.name}
                                </option>
                            ))}
                        </select>
                        <InputError id="emergency-recipient-error" message={errors.recipient_id} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="emergency-address">Dirección de entrega</Label>
                        <textarea
                            id="emergency-address"
                            value={data.address}
                            onChange={(event) => setData('address', event.target.value)}
                            className="border-input bg-background focus-visible:ring-ring w-full resize-y rounded-md border px-3 py-2 outline-hidden focus-visible:ring-2"
                            rows={3}
                            maxLength={255}
                            required
                            aria-invalid={Boolean(errors.address)}
                            aria-describedby={errors.address ? 'emergency-address-error' : 'emergency-address-help'}
                        />
                        <p id="emergency-address-help" className="text-muted-foreground text-sm">
                            La corrección de dirección se aplica a este envío.
                        </p>
                        <InputError id="emergency-address-error" message={errors.address} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="emergency-edit-status">Estado</Label>
                        <select
                            id="emergency-edit-status"
                            value={data.status}
                            onChange={(event) => setData('status', event.target.value)}
                            className="form-select dark:[color-scheme:dark]"
                            disabled={allowedStatuses.length < 2}
                            aria-invalid={Boolean(errors.status)}
                            aria-describedby="emergency-state-help"
                        >
                            {allowedStatuses.map((status) => (
                                <option key={status} value={status}>
                                    {statuses[status] ?? status}
                                </option>
                            ))}
                        </select>
                        <p id="emergency-state-help" className="text-muted-foreground text-sm">
                            {allowedStatuses.length < 2
                                ? 'El envío no tiene cambios de estado disponibles desde esta pantalla.'
                                : 'Se muestran los estados permitidos para este envío.'}
                        </p>
                        <InputError message={errors.status} />
                    </div>
                    <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
                        <Button variant="outline" asChild>
                            <Link href="/emergency">Volver a envíos</Link>
                        </Button>
                        <Button type="submit" disabled={processing || !isDirty} className="bg-brand hover:bg-brand-dark text-white">
                            {processing ? 'Guardando…' : 'Guardar corrección'}
                        </Button>
                    </div>
                </form>
                <section aria-labelledby="emergency-audit" className="bg-card max-w-3xl rounded-xl border">
                    <h2 id="emergency-audit" className="border-b px-5 py-4 text-base font-semibold">
                        Historial de cambios
                    </h2>
                    {audit.data.length === 0 && (
                        <p className="text-muted-foreground px-5 py-4 text-sm">Este envío aún no tiene cambios registrados.</p>
                    )}
                    <ul className="divide-y">
                        {audit.data.map((entry) => (
                            <li key={entry.id} className="grid gap-3 px-5 py-4 text-sm">
                                <div className="flex flex-wrap justify-between gap-2">
                                    <p className="font-medium">{entry.user ?? 'Usuario sin nombre'}</p>
                                    {entry.logged_at && (
                                        <time className="text-muted-foreground" dateTime={entry.logged_at}>
                                            {auditDate.format(new Date(entry.logged_at))}
                                        </time>
                                    )}
                                </div>
                                {entry.changes ? (
                                    <dl className="grid gap-3">
                                        {Object.entries(entry.changes).map(([field, values]) => (
                                            <div key={field}>
                                                <dt className="font-medium">{fieldLabels[field] ?? field}</dt>
                                                <dd className="text-muted-foreground wrap-anywhere">Antes: {auditValue(field, values.before)}</dd>
                                                <dd className="wrap-anywhere">Después: {auditValue(field, values.after)}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                ) : (
                                    <p className="text-muted-foreground">{entry.description}</p>
                                )}
                            </li>
                        ))}
                    </ul>
                    <Pagination page={audit} />
                </section>
            </div>
        </AppLayout>
    );
}
