import { Head, Link, usePage } from '@inertiajs/react';
import { useMemo } from 'react';

import FlashMessage from '@/components/flash-message';
import PageHeader from '@/components/page-header';
import ContractFilters from '@/components/ContractFilters';
import ContractTable from '@/components/ContractTable';
import useListFilters from '@/hooks/use-list-filters';
import AppLayout from '@/layouts/app-layout';
import type { Paginated } from '@/types/pagination';

export type State = 'active' | 'expired' | 'cancelled';
export type DisplayState = State | 'pending';
export type StatusFilter = 'all' | DisplayState;

export type PaymentFrequency = 'single' | 'monthly' | 'quarterly' | 'annual';

export type Contract = {
    id: number;
    contract_number: string;
    title: string;
    company: string | null;
    tax_id: string | null;
    start_date: string;
    end_date: string;
    amount: string;
    payment_frequency: PaymentFrequency;
    status: State;
    is_pending: boolean;
    can_edit: boolean;
    can_delete: boolean;
    can_cancel: boolean;
};

export type PageProps = {
    contracts: Paginated<Contract> & { total: number };
    filters: { search: string; status: StatusFilter };
    flash?: { success?: string | null };
    auth: { user: { permissions: string[] } | null };
};

export type PermissionFlags = {
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    canCancel: boolean;
};

export default function ContractsIndex() {
    const { contracts, filters, flash, auth } = usePage<PageProps>().props;

    const permissions = auth.user?.permissions ?? [];
    const permFlags = useMemo(() => ({
        canCreate: permissions.includes('contracts.create'),
        canUpdate: permissions.includes('contracts.update'),
        canDelete: permissions.includes('contracts.delete'),
        canCancel: permissions.includes('contracts.cancel'),
    }), [permissions]);

    const { search, setSearch, status, setStatus, hasFilters } = useListFilters<StatusFilter>('/contracts', filters);

    return (
        <AppLayout breadcrumbs={[{ title: 'Contratos', href: '/contracts' }]}>
            <Head title="Contratos" />
            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader
                    title="Contratos"
                    description="Administra los contratos comerciales, sus condiciones económicas y períodos de vigencia."
                >
                    {permFlags.canCreate && (
                        <Link href="/contracts/create" className="btn-brand">Registrar contrato</Link>
                    )}
                </PageHeader>

                <FlashMessage message={flash?.success} />

                <ContractFilters
                    search={search}
                    setSearch={setSearch}
                    status={status}
                    setStatus={setStatus}
                    hasFilters={hasFilters}
                />

                <ContractTable
                    contracts={contracts}
                    permissions={permFlags}
                    hasFilters={hasFilters}
                />
            </div>
        </AppLayout>
    );
}