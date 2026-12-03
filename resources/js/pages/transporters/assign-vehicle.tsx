import { Head, Link, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

import PageHeader from '@/components/page-header';
import ManagerOnly from '@/components/transporters/manager-only';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';

type VehicleOption = { id: number; label: string };

type Props = {
    driver: {
        id: number;
        full_name: string;
        vehicle_id: number | null;
    };
    vehicles: VehicleOption[];
};

export default function AssignVehicle({ driver, vehicles }: Props) {
    const { data, setData, transform, patch, processing, errors } = useForm({
        vehicle_id: driver.vehicle_id ? String(driver.vehicle_id) : '',
    });

    transform((d) => ({ vehicle_id: d.vehicle_id === '' ? null : Number(d.vehicle_id) }));

    const submit = (event: FormEvent) => {
        event.preventDefault();
        patch(`/transporters/${driver.id}/vehicle`);
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Transportistas', href: '/transporters' },
                { title: 'Asignar vehículo', href: `/transporters/${driver.id}/vehicle` },
            ]}
        >
            <ManagerOnly>
                <Head title="Asignar vehículo" />
                <div className="flex w-full flex-col gap-6 p-6 lg:p-8">
                    <PageHeader
                        eyebrow="Mi zona"
                        title="Asignar vehículo"
                        description={`Elegí el vehículo que conducirá ${driver.full_name}.`}
                    />

                    <form onSubmit={submit} className="bg-card flex max-w-xl flex-col gap-5 rounded-xl border p-6">
                        <div className="grid gap-1.5">
                            <Label htmlFor="vehicle_id" className="text-xs">
                                Vehículo
                            </Label>
                            <select
                                id="vehicle_id"
                                value={data.vehicle_id}
                                onChange={(event) => setData('vehicle_id', event.target.value)}
                                className="filter-select bg-background h-10 dark:[color-scheme:dark]"
                            >
                                <option value="">Sin vehículo</option>
                                {vehicles.map((vehicle) => (
                                    <option key={vehicle.id} value={vehicle.id}>
                                        {vehicle.label}
                                    </option>
                                ))}
                            </select>
                            {errors.vehicle_id && <p className="text-sm text-red-600">{errors.vehicle_id}</p>}
                            <p className="text-muted-foreground text-xs">
                                Solo aparecen vehículos disponibles de tu zona. "Sin vehículo" libera el actual.
                            </p>
                        </div>
 
                        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <Link
                                href="/transporters"
                                className="bg-background hover:bg-muted inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition"
                            >
                                Cancelar
                            </Link>
                            <button
                                type="submit"
                                disabled={processing}
                                className="btn-brand inline-flex h-10 items-center justify-center px-4 disabled:opacity-50"
                            >
                                {processing ? 'Guardando…' : 'Guardar'}
                            </button>
                        </div>
                    </form>
                </div>
            </ManagerOnly>
        </AppLayout>
    );
}