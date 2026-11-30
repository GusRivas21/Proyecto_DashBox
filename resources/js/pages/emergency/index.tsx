import { Head, Link } from '@inertiajs/react';
import { Pencil } from 'lucide-react';

import PageHeader from '@/components/page-header';
import Pagination from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

type Shipment = {
    id: number;
    code: string;
    company: string | null;
    zone: string | null;
    recipient: string | null;
    address: string | null;
    status: string;
};

export default function EmergencyShipments({
    shipments,
    filters,
    zone,
    statuses,
    canEdit,
}: {
    shipments: Paginated<Shipment>;
    filters: { search: string; status: string };
    zone: string | null;
    statuses: Record<string, string>;
    canEdit: boolean;
}) {
    const { search, setSearch, status, setStatus, hasFilters } = useListFilters('/emergency', filters);

    return (
        <AppLayout breadcrumbs={[{ title: 'Edición de emergencia', href: '/emergency' }]}>
            <Head title="Edición de emergencia" />
            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader
                    eyebrow={zone ? `Zona ${zone}` : 'Todas las zonas'}
                    title="Edición de emergencia"
                    description="Busca un envío para corregir sus datos de entrega."
                />
                <div className="grid gap-4 sm:grid-cols-[minmax(0,24rem)_14rem_auto] sm:items-end">
                    <div className="grid gap-2">
                        <Label htmlFor="emergency-search">Buscar envío</Label>
                        <Input
                            id="emergency-search"
                            type="search"
                            value={search}
                            maxLength={100}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Código, destinatario o empresa"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="emergency-status">Estado</Label>
                        <select
                            id="emergency-status"
                            value={status}
                            onChange={(event) => setStatus(event.target.value)}
                            className="form-select dark:[color-scheme:dark]"
                        >
                            <option value="all">Todos</option>
                            {Object.entries(statuses).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>
                    {hasFilters && (
                        <Button
                            type="button"
                            variant="ghost"
                            className="w-fit"
                            onClick={() => {
                                setSearch('');
                                setStatus('all');
                            }}
                        >
                            Limpiar filtros
                        </Button>
                    )}
                </div>
                <section aria-label="Envíos" className="bg-card rounded-xl border">
                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th scope="col">Envío</th>
                                    <th scope="col">Empresa</th>
                                    <th scope="col">Destinatario</th>
                                    <th scope="col">Dirección de entrega</th>
                                    <th scope="col">Zona</th>
                                    <th scope="col">Estado</th>
                                    {canEdit && <th scope="col">Acción</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {shipments.data.length === 0 && (
                                    <tr>
                                        <td colSpan={canEdit ? 7 : 6} className="empty">
                                            No se encontraron envíos.
                                        </td>
                                    </tr>
                                )}
                                {shipments.data.map((shipment) => (
                                    <tr key={shipment.id}>
                                        <th scope="row" className="px-5 py-3 text-sm font-semibold whitespace-nowrap">
                                            {shipment.code}
                                        </th>
                                        <td>{shipment.company ?? '—'}</td>
                                        <td>{shipment.recipient ?? '—'}</td>
                                        <td className="max-w-80 wrap-anywhere">{shipment.address ?? '—'}</td>
                                        <td>{shipment.zone ?? '—'}</td>
                                        <td>
                                            <Badge variant="outline">{statuses[shipment.status] ?? shipment.status}</Badge>
                                        </td>
                                        {canEdit && (
                                            <td>
                                                <Button asChild variant="outline" size="sm">
                                                    <Link href={`/emergency/${shipment.id}/edit`} aria-label={`Editar envío ${shipment.code}`}>
                                                        <Pencil aria-hidden="true" /> Editar
                                                    </Link>
                                                </Button>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <Pagination page={shipments} />
                </section>
            </div>
        </AppLayout>
    );
}
