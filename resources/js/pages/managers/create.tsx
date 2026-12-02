import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { useMemo, useState, type SubmitEvent } from 'react';

import FlashMessage from '@/components/flash-message';
import InputError from '@/components/input-error';
import PageHeader from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';

type Zone = {
    id: number;
    department: string;
    district: string;
};

type ManagerForm = {
    first_name: string;
    last_name: string;
    national_id: string;
    phone: string;
    zone_id: string;
    email: string;
    password: string;
    password_confirmation: string;
};

export default function CreateManager({ zones }: { zones: Zone[] }) {
    const { flash } = usePage<{ flash?: { error?: string | null } }>().props;

    const { data, setData, post, processing, errors } = useForm<ManagerForm>({
        first_name: '',
        last_name: '',
        national_id: '',
        phone: '',
        zone_id: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const [department, setDepartment] = useState('');

    const departments = useMemo(
        () => [...new Set(zones.map((z) => z.department))].sort(),
        [zones],
    );

    const districts = useMemo(
        () => zones.filter((z) => z.department === department),
        [zones, department],
    );

    const submit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        post('/managers');
    };

    const field = (
        k: keyof ManagerForm,
        label: string,
        opts: {
            type?: string;
            placeholder?: string;
            autoComplete?: string;
            hint?: string;
        } = {},
    ) => (
        <div className="form-field">
            <Label htmlFor={k} className="text-sm">
                {label} <span className="text-destructive">*</span>
            </Label>

            <Input
                id={k}
                type={opts.type ?? 'text'}
                value={data[k]}
                placeholder={opts.placeholder}
                autoComplete={opts.autoComplete ?? 'off'}
                onChange={(e) => setData(k, e.target.value)}
                aria-invalid={!!errors[k]}
                className="h-11"
            />

            {opts.hint && !errors[k] && (
                <p className="text-xs text-muted-foreground">{opts.hint}</p>
            )}

            <InputError message={errors[k]} />
        </div>
    );

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Gerentes', href: '/managers' },
                { title: 'Registrar gerente', href: '/managers/create' },
            ]}
        >
            <Head title="Registrar gerente" />

            <div className="flex flex-col gap-8 p-6 lg:p-8">
                <PageHeader
                    title="Registrar gerente"
                    description="Crea su cuenta y asigna la zona que administrará."
                />

                <FlashMessage message={flash?.error} type="error" />

                <form
                    onSubmit={submit}
                    noValidate
                    className="w-full rounded-xl border bg-card p-8"
                >
                    {/* Información personal */}
                    <section>
                        <h2 className="text-base font-semibold">
                            Información personal
                        </h2>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Datos de identificación y zona del gerente.
                        </p>

                        <div className="form-grid">
                            {field('first_name', 'Nombre', {
                                placeholder: 'Nombre del gerente',
                            })}

                            {field('last_name', 'Apellido', {
                                placeholder: 'Apellido del gerente',
                            })}

                            {field('national_id', 'Documento de identidad', {
                                placeholder: '00000000-0',
                            })}

                            {/* Departamento */}
                            <div className="form-field">
                                <Label htmlFor="department" className="text-sm">
                                    Departamento{' '}
                                    <span className="text-destructive">*</span>
                                </Label>

                                <select
                                    id="department"
                                    value={department}
                                    onChange={(e) => {
                                        setDepartment(e.target.value);
                                        setData('zone_id', '');
                                    }}
                                    className="form-select"
                                >
                                    <option value="">
                                        Selecciona un departamento
                                    </option>

                                    {departments.map((d) => (
                                        <option key={d} value={d}>
                                            {d}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Distrito */}
                            <div className="form-field">
                                <Label htmlFor="zone_id" className="text-sm">
                                    Distrito{' '}
                                    <span className="text-destructive">*</span>
                                </Label>

                                <select
                                    id="zone_id"
                                    value={data.zone_id}
                                    onChange={(e) =>
                                        setData('zone_id', e.target.value)
                                    }
                                    disabled={!department}
                                    aria-invalid={!!errors.zone_id}
                                    className="form-select"
                                >
                                    <option value="">
                                        {department
                                            ? 'Selecciona un distrito'
                                            : 'Elige primero el departamento'}
                                    </option>

                                    {districts.map((z) => (
                                        <option key={z.id} value={z.id}>
                                            {z.district}
                                        </option>
                                    ))}
                                </select>

                                <InputError message={errors.zone_id} />
                            </div>
                        </div>
                    </section>

                    {/* Cuenta de acceso */}
                    <section className="mt-10 border-t pt-8">
                        <h2 className="text-base font-semibold">
                            Cuenta de acceso
                        </h2>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Con estas credenciales el gerente ingresará a la plataforma.
                        </p>

                        <div className="form-grid">
                            {field('email', 'Correo electrónico', {
                                type: 'email',
                                placeholder: 'gerente@ejemplo.com',
                                autoComplete: 'off',
                            })}

                            {field('phone', 'Teléfono', {
                                type: 'tel',
                                placeholder: '0000-0000',
                            })}

                            {field('password', 'Contraseña', {
                                type: 'password',
                                placeholder: 'Definir contraseña',
                                autoComplete: 'new-password',
                                hint: 'Mínimo 8 caracteres.',
                            })}

                            {field('password_confirmation', 'Confirmar contraseña', {
                                type: 'password',
                                placeholder: 'Repetir contraseña',
                                autoComplete: 'new-password',
                            })}
                        </div>

                        <p className="mt-5 text-xs text-muted-foreground">
                            El rol Gerente se asigna automáticamente.
                        </p>
                    </section>

                    {/* Acciones */}
                    <div className="mt-10 flex items-center justify-between border-t pt-6">
                        <Button
                            type="button"
                            variant="outline"
                            className="h-11 px-6"
                            asChild
                        >
                            <Link href="/managers">Cancelar</Link>
                        </Button>

                        <Button
                            type="submit"
                            disabled={processing}
                            className="h-11 bg-brand px-6 text-white hover:bg-brand-dark"
                        >
                            {processing && (
                                <LoaderCircle className="h-4 w-4 animate-spin" />
                            )}
                            Guardar gerente
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
