import { Head, usePage } from '@inertiajs/react';

import FlashMessage from '@/components/flash-message';
import PageHeader from '@/components/page-header';
import VehicleForm, { type ManagerOption } from '@/components/vehicles/vehicle-form';
import AppLayout from '@/layouts/app-layout';

export default function CreateVehicle({ managers, managerId }: { managers: ManagerOption[]; managerId: number | null }) {
    const { flash } = usePage<{ flash?: { error?: string | null } }>().props;

    return (
        <AppLayout breadcrumbs={[{ title: 'Vehículos', href: '/vehicles' }, { title: 'Registrar', href: '/vehicles/create' }]}>
            <Head title="Registrar camión" />
            <div className="flex w-full flex-col gap-6 p-6 lg:p-8">
                <PageHeader title="Registrar camión" description="Agregá un vehículo a la flota para que pueda asignarse a un transportista." />
                <FlashMessage type="error" message={flash?.error} />
                <VehicleForm mode="create" managers={managers} managerId={managerId} />
            </div>
        </AppLayout>
    );
}
