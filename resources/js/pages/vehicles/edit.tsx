import { Head, usePage } from '@inertiajs/react';

import FlashMessage from '@/components/flash-message';
import PageHeader from '@/components/page-header';
import VehicleForm from '@/components/vehicles/vehicle-form';
import AppLayout from '@/layouts/app-layout';

type Vehicle = { id: number; plate: string; brand: string; model: string; year: number; capacity: string };

export default function EditVehicle({ vehicle }: { vehicle: Vehicle }) {
    const { flash } = usePage<{ flash?: { error?: string | null } }>().props;

    return (
        <AppLayout breadcrumbs={[{ title: 'Vehículos', href: '/vehicles' }, { title: 'Editar', href: `/vehicles/${vehicle.id}/edit` }]}>
            <Head title="Editar vehículo" />
            <div className="flex w-full flex-col gap-6 p-6 lg:p-8">
                <PageHeader eyebrow={vehicle.plate} title="Editar vehículo" description="Actualizá los datos técnicos del camión." />
                <FlashMessage type="error" message={flash?.error} />
                <VehicleForm
                    mode="edit"
                    managerId={null}
                    vehicleId={vehicle.id}
                    initialValues={{
                        manager_id: '',
                        plate: vehicle.plate,
                        brand: vehicle.brand,
                        model: vehicle.model,
                        year: String(vehicle.year),
                        capacity: String(vehicle.capacity),
                    }}
                />
            </div>
        </AppLayout>
    );
}
