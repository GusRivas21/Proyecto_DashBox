import { Head, Link, usePage } from '@inertiajs/react';
import { useMemo } from 'react';

import FlashMessage from '@/components/flash-message';
import PageHeader from '@/components/page-header';
import ShipmentFilters from '@/components/ShipmentFilters';
import ShipmentTable from '@/components/ShipmentTable';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

export type Status = 'registered' | 'assigned' | 'in_transit' | 'delivered' | 'returned' | 'cancelled';
export type StatusFilter = 'all' | Status;

export type Shipment = {
    id: number;
    recipient: string | null;
    size: string;
    cargo_type: string;
    status: Status;
    created_at: string;
    editable: boolean;
};

export type PageProps = {
    shipments: Paginated<Shipment>;
    filters: { search: string; status: StatusFilter; date_from: string; date_to: string };
    errors?: { date_from?: string; date_to?: string };
    flash?: { success?: string | null; error?: string | null };
    auth: { user: { permissions: string[] } | null };
};

export type PermissionFlags = {
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
};

export default function ShipmentsIndex() {
    const { shipments, filters, flash, auth, errors } = usePage<PageProps>().props;

    const permissions = auth.user?.permissions ?? [];
    const permFlags = useMemo(() => ({
        canCreate: permissions.includes('shipments.create'),
        canUpdate: permissions.includes('shipments.edit'),
        canDelete: permissions.includes('shipments.delete'),
    }), [permissions]);

    const { search, setSearch, status, setStatus, hasFilters } = useListFilters<StatusFilter>('/shipments', filters, 'status');

    return (
        <AppLayout breadcrumbs={[{ title: 'Envíos', href: '/shipments' }]}>
            <Head title="Envíos" />

            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader
                    eyebrow="Mi empresa"
                    title="Envíos"
                    description="Registra tus pedidos y consulta el estado de cada envío."
                >
                    {permFlags.canCreate && (
                        <Link href="/shipments/create" className="btn-brand">
                            Registrar envío
                        </Link>
                    )}
                </PageHeader>

                <FlashMessage message={flash?.success} type="success" />
                <FlashMessage message={flash?.error} type="error" />

                <ShipmentFilters
                    filters={filters}
                    errors={errors}
                    search={filters.search}
                    setSearch={setSearch}
                    status={filters.status}
                    setStatus={setStatus}
                    hasFilters={hasFilters}
                />

                <ShipmentTable
                    shipments={shipments}
                    permissions={permFlags}
                    hasFilters={hasFilters}
                />
            </div>
        </AppLayout>
    );
}