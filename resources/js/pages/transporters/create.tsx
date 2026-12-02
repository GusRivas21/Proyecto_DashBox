import { Head, usePage } from '@inertiajs/react';

import FlashMessage from '@/components/flash-message';
import PageHeader from '@/components/page-header';
import DriverForm, { type DriverOption, type DriverOptions } from '@/components/transporters/driver-form';
import ManagerOnly from '@/components/transporters/manager-only';
import AppLayout from '@/layouts/app-layout';

export default function CreateTransporter({
    options,
    managerId,
    managerZone,
}: {
    options: DriverOptions;
    managerId: number;
    managerZone: DriverOption;
}) {
    const { flash } = usePage<{ flash?: { error?: string | null } }>().props;

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Transportistas', href: '/transporters' },
                { title: 'Registrar', href: '/transporters/create' },
            ]}
        >
            <ManagerOnly>
                <Head title="Registrar transportista" />
                <div className="flex w-full flex-col gap-6 p-6 lg:p-8">
                    <PageHeader
                        eyebrow={managerZone.label}
                        title="Registrar transportista"
                        description="Agregá un transportista a tu zona y creá su cuenta de acceso."
                    />

                    <FlashMessage type="error" message={flash?.error} />
                    <DriverForm mode="create" options={options} managerZone={managerZone} initialValues={{ manager_id: String(managerId) }} />
                </div>
            </ManagerOnly>
        </AppLayout>
    );
}
