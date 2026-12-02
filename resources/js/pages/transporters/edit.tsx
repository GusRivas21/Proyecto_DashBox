import { Head } from '@inertiajs/react';

import PageHeader from '@/components/page-header';
import DriverForm, { type DriverFormValues, type DriverOption, type DriverOptions } from '@/components/transporters/driver-form';
import ManagerOnly from '@/components/transporters/manager-only';
import AppLayout from '@/layouts/app-layout';

type Transporter = {
    id: number;
    first_name: string;
    last_name: string;
    national_id: string;
    license_number: string;
    phone: string | null;
    manager_id: number;
    vehicle_id: number | null;
};

export default function EditTransporter({
    transporter,
    options,
    managerZone,
}: {
    transporter: Transporter;
    options: DriverOptions;
    managerZone: DriverOption;
}) {
    const initialValues: Partial<DriverFormValues> = {
        first_name: transporter.first_name,
        last_name: transporter.last_name,
        national_id: transporter.national_id.replace(/^(\d{8})(\d)$/, '$1-$2'),
        license_number: transporter.license_number,
        phone: transporter.phone ?? '',
        manager_id: String(transporter.manager_id),
        vehicle_id: transporter.vehicle_id === null ? '' : String(transporter.vehicle_id),
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Transportistas', href: '/transporters' },
                { title: 'Editar', href: `/transporters/${transporter.id}/edit` },
            ]}
        >
            <ManagerOnly>
                <Head title="Editar transportista" />
                <div className="flex w-full flex-col gap-6 p-6 lg:p-8">
                    <PageHeader
                        eyebrow={managerZone.label}
                        title="Editar transportista"
                        description={`${transporter.first_name} ${transporter.last_name}`}
                    />

                    <DriverForm
                        key={transporter.id}
                        mode="edit"
                        transporterId={transporter.id}
                        options={options}
                        initialValues={initialValues}
                        managerZone={managerZone}
                    />
                </div>
            </ManagerOnly>
        </AppLayout>
    );
}
