import { Head, usePage } from '@inertiajs/react';
import { UserRoundPlus } from 'lucide-react';

import FlashMessage from '@/components/flash-message';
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
                <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6 lg:p-8">
                    <div className="flex items-start gap-4">
                        <div className="bg-brand/10 text-brand dark:text-brand-light mt-1 rounded-xl p-3">
                            <UserRoundPlus className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                            <p className="eyebrow">Administración de personal</p>
                            <h1 className="mt-1 text-2xl font-bold tracking-tight">Registrar transportista</h1>
                            <p className="text-muted-foreground mt-1 max-w-2xl text-sm leading-relaxed">
                                Registra al transportista de tu zona y crea su cuenta de acceso.
                            </p>
                        </div>
                    </div>

                    <FlashMessage type="error" message={flash?.error} />
                    <DriverForm mode="create" options={options} managerZone={managerZone} initialValues={{ manager_id: String(managerId) }} />
                </div>
            </ManagerOnly>
        </AppLayout>
    );
}
