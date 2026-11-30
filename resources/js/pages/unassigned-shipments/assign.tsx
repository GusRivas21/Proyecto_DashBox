import { Head, Link, router, useForm } from '@inertiajs/react';
import { useEffect } from 'react';

import PageHeader from '@/components/page-header';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';

type Shipment = {
    id: number;
    code: string;
    company: string | null;
    recipient: string | null;
    district: string | null;
    address: string | null;
    size: 'small' | 'medium' | 'large' | null;
    cargo_type: 'fragile' | 'neutral' | 'heavy' | null;
};

type Driver = {
    id: number;
    name: string;
    zone: string | null;
    vehicle: string | null;
    plate: string | null;
};

type PageProps = {
    shipment: Shipment;
    drivers: Driver[];
};

const sizeLabels = { small: 'pequeño', medium: 'mediano', large: 'grande' };
const cargoLabels = { fragile: 'Frágil', neutral: 'No frágil', heavy: 'Carga pesada' };

export default function AssignShipment({ shipment, drivers }: PageProps) {
    const { data, setData, post, processing, errors } = useForm({ driver_id: '' });

    const selected = drivers.find((d) => String(d.id) === data.driver_id);
    const zone = shipment.district ?? 'tu zona';
    const noDrivers = drivers.length === 0;

    // Si al recargar la lista el transportista elegido ya no está, se limpia la selección
    useEffect(() => {
        if (data.driver_id && !drivers.some((d) => String(d.id) === data.driver_id)) {
            setData('driver_id', '');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [drivers]);

    const submit = () => {
        post(`/unassigned-shipments/${shipment.id}/assign`, {
            preserveScroll: true,
            // Al fallar, se actualiza la lista y el gerente puede elegir otro
            onError: () => router.reload({ only: ['drivers'] }),
        });
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Envíos pendientes', href: '/unassigned-shipments' },
                { title: 'Asignar envío', href: `/unassigned-shipments/${shipment.id}/assign` },
            ]}
        >
            <Head title="Asignar envío" />

            <div className="flex flex-col gap-6 p-6 lg:p-8">
                <PageHeader
                    eyebrow={`Zona ${zone}`}
                    title="Asignar envío"
                    description={`Selecciona un transportista disponible de ${zone}.`}
                />

                {/* Resumen del envío */}
                <div className="rounded-xl border bg-card p-6">
                    <div className="flex items-start justify-between">
                        <h2 className="text-2xl font-semibold">{shipment.code}</h2>
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-400">
                            Pendiente
                        </span>
                    </div>

                    <p className="mt-3 font-medium">
                        {shipment.company ?? '—'} → {shipment.recipient ?? '—'}
                    </p>

                    <p className="mt-2 text-sm text-muted-foreground">
                        {[
                            shipment.district,
                            shipment.address,
                            shipment.size ? `Tamaño ${sizeLabels[shipment.size]}` : null,
                            shipment.cargo_type ? cargoLabels[shipment.cargo_type] : null,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>
                </div>

                <div className="rounded-xl border bg-card p-6">
                    {/* Error de validación */}
                    {errors.driver_id && (
                        <div
                            role="alert"
                            className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
                        >
                            <p className="font-semibold">No se pudo asignar el envío</p>
                            <p className="mt-0.5">
                                {errors.driver_id} Elige otro transportista o revisa la selección. La lista se
                                actualizó.
                            </p>
                        </div>
                    )}

                    {/* Sin candidatos */}
                    {noDrivers && (
                        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-400">
                            No hay transportistas disponibles en {zone}. No se puede realizar la asignación.
                        </div>
                    )}

                    <div className="flex flex-wrap gap-4">
                        <div className="grid w-72 gap-1.5">
                            <Label htmlFor="driver" className="text-xs">
                                Transportista disponible *
                            </Label>
                            <select
                                id="driver"
                                value={data.driver_id}
                                onChange={(e) => setData('driver_id', e.target.value)}
                                disabled={noDrivers}
                                className="filter-select"
                            >
                                <option value="">Selecciona un transportista</option>

                                {drivers.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.name} · {d.zone ?? '—'}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid w-72 gap-1.5">
                            <Label htmlFor="vehicle" className="text-xs">
                                Vehículo asociado
                            </Label>
                            <input
                                id="vehicle"
                                readOnly
                                value={selected?.vehicle ?? ''}
                                placeholder="Se completa al elegir transportista"
                                className="filter-select"
                            />
                        </div>
                    </div>

                    {/* Tabla de transportistas */}
                    <div className="mt-6 overflow-x-auto">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Transportista</th>
                                    <th>Zona</th>
                                    <th>Disponibilidad</th>
                                    <th>Vehículo actual</th>
                                </tr>
                            </thead>

                            <tbody>
                                {noDrivers && (
                                    <tr>
                                        <td colSpan={4} className="empty">
                                            No hay candidatos disponibles.
                                        </td>
                                    </tr>
                                )}

                                {drivers.map((d) => (
                                    <tr
                                        key={d.id}
                                        onClick={() => setData('driver_id', String(d.id))}
                                        className={`cursor-pointer ${
                                            String(d.id) === data.driver_id ? 'bg-brand/5' : ''
                                        }`}
                                    >
                                        <td>{d.name}</td>
                                        <td>{d.zone ?? '—'}</td>
                                        <td className="text-green-700 dark:text-green-400">Disponible</td>
                                        <td>{d.plate ?? '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Validación */}
                    <div className="mt-6 rounded-lg border border-brand/20 bg-brand/5 px-4 py-3 text-sm">
                        <p className="font-semibold text-brand dark:text-brand-light">
                            Validación de zona y disponibilidad
                        </p>
                        <p className="mt-0.5 text-muted-foreground">
                            Envío {zone} · Transportista {selected?.zone ?? zone} · Disponible. Se comprueba
                            de nuevo antes de guardar la asignación.
                        </p>
                    </div>

                    {/* Acciones */}
                    <div className="mt-6 flex items-center justify-between">
                        <Link
                            href="/unassigned-shipments"
                            className="rounded-md border px-4 py-2 text-sm font-medium"
                        >
                            Cancelar
                        </Link>

                        <button
                            type="button"
                            onClick={submit}
                            disabled={!data.driver_id || processing || noDrivers}
                            className="rounded-md bg-brand px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                            Confirmar asignación
                        </button>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}