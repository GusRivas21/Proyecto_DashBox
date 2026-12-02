import { Link, useForm } from '@inertiajs/react';
import type { SubmitEvent } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type ManagerOption = { id: number; label: string };
export type VehicleValues = { manager_id: string; plate: string; brand: string; model: string; year: string; capacity: string };

const emptyVehicle: VehicleValues = { manager_id: '', plate: '', brand: '', model: '', year: '', capacity: '' };

export default function VehicleForm({
    mode,
    managers = [],
    managerId,
    vehicleId,
    initialValues,
}: {
    mode: 'create' | 'edit';
    managers?: ManagerOption[];
    managerId: number | null;
    vehicleId?: number;
    initialValues?: Partial<VehicleValues>;
}) {
    const { data, setData, post, put, processing, errors } = useForm<VehicleValues>({
        ...emptyVehicle,
        ...initialValues,
        manager_id: initialValues?.manager_id ?? (managerId ? String(managerId) : ''),
    });

    const submit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (mode === 'edit' && vehicleId) {
            put(`/vehicles/${vehicleId}`);
            return;
        }
        post('/vehicles');
    };

    return (
        <form onSubmit={submit} className="bg-card divide-y overflow-hidden rounded-xl border">
            <section className="grid gap-x-5 gap-y-4 px-5 py-5 sm:grid-cols-2 lg:grid-cols-3 sm:px-6" aria-labelledby="vehicle-details">
                <h2 id="vehicle-details" className="sm:col-span-2 lg:col-span-3 text-base font-semibold">Datos del vehículo</h2>
                {mode === 'create' && managerId === null && (
                    <div className="grid content-start gap-2">
                        <Label htmlFor="manager_id">Gerente responsable <span className="text-destructive">*</span></Label>
                        <select id="manager_id" value={data.manager_id} onChange={(event) => setData('manager_id', event.target.value)} required aria-invalid={!!errors.manager_id} className="form-select">
                            <option value="">Seleccioná un gerente</option>
                            {managers.map((manager) => <option key={manager.id} value={manager.id}>{manager.label}</option>)}
                        </select>
                        <InputError message={errors.manager_id} />
                    </div>
                )}
                <Field id="plate" label="Número de placa" value={data.plate} onChange={(value) => setData('plate', value.toUpperCase())} error={errors.plate} required maxLength={15} placeholder="P123-456" />
                <Field id="brand" label="Marca" value={data.brand} onChange={(value) => setData('brand', value)} error={errors.brand} required maxLength={50} placeholder="Isuzu" />
                <Field id="model" label="Modelo" value={data.model} onChange={(value) => setData('model', value)} error={errors.model} required maxLength={50} placeholder="NPR" />
                <Field id="year" label="Año" type="number" value={data.year} onChange={(value) => setData('year', value)} error={errors.year} required min={1980} max={new Date().getFullYear() + 1} />
                <Field id="capacity" label="Capacidad de carga (kg)" type="number" value={data.capacity} onChange={(value) => setData('capacity', value)} error={errors.capacity} required min={0.01} step="0.01" />
                {mode === 'create' && <div className="text-muted-foreground self-end pb-2 text-sm">El vehículo quedará Disponible al registrarse.</div>}
            </section>
            <div className="flex flex-col-reverse gap-3 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                <Button type="button" variant="outline" className="h-10 px-5" asChild><Link href="/vehicles">Cancelar</Link></Button>
                <Button type="submit" disabled={processing} className="h-10 bg-[#1B6272] px-5 text-white hover:bg-[#164E5B]">
                    {processing ? 'Guardando…' : mode === 'edit' ? 'Guardar cambios' : 'Registrar camión'}
                </Button>
            </div>
        </form>
    );
}

function Field({ id, label, value, onChange, error, required, maxLength, placeholder, type = 'text', min, max, step }: {
    id: string; label: string; value: string; onChange: (value: string) => void; error?: string; required?: boolean;
    maxLength?: number; placeholder?: string; type?: string; min?: number; max?: number; step?: string;
}) {
    return (
        <div className="grid content-start gap-2">
            <Label htmlFor={id}>{label} {required && <span className="text-destructive">*</span>}</Label>
            <Input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} maxLength={maxLength} placeholder={placeholder} min={min} max={max} step={step} aria-invalid={!!error} className="h-11" />
            <InputError message={error} />
        </div>
    );
}
