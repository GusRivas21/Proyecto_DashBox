import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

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

type Company = {
    id: number;
    legal_name: string;
    name: string;
    tax_id: string;
    phone: string;
    zone_id: number;
    email: string | null;
};

type CompanyForm = {
    legal_name: string;
    name: string;
    tax_id: string;
    zone_id: string;
    phone: string;
    email: string;
    password: string;
    password_confirmation: string;
};

export default function EditCompany({ company, zones }: { company: Company; zones: Zone[] }) {
    const { flash } = usePage<{ flash?: { error?: string | null } }>().props;

    const { data, setData, put, processing, errors } = useForm<CompanyForm>({
        legal_name: company.legal_name,
        name: company.name,
        tax_id: company.tax_id,
        zone_id: String(company.zone_id),
        phone: company.phone,
        email: company.email ?? '',
        password: '',
        password_confirmation: '',
    });

    const [department, setDepartment] = useState(
        zones.find((z) => z.id === company.zone_id)?.department ?? '',
    );

    const departments = useMemo(
        () => [...new Set(zones.map((z) => z.department))].sort(),
        [zones],
    );

    const districts = useMemo(
        () => zones.filter((z) => z.department === department),
        [zones, department],
    );

    const submit = (e: FormEvent) => {
        e.preventDefault();
        put(`/companies/${company.id}`);
    };

    const field = (
        k: keyof CompanyForm,
        label: string,
        opts: {
            type?: string;
            placeholder?: string;
            autoComplete?: string;
            hint?: string;
            optional?: boolean;
        } = {},
    ) => (
        <div className="form-field">
            <Label htmlFor={k} className="text-sm">
                {label} {!opts.optional && <span className="text-destructive">*</span>}
            </Label>

            <Input
                id={k}
                type={opts.type ?? 'text'}
                value={data[k]}
                placeholder={opts.placeholder}
                autoComplete={opts.autoComplete}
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
                { title: 'Empresas', href: '/companies' },
                { title: 'Editar empresa', href: `/companies/${company.id}/edit` },
            ]}
        >
            <Head title="Editar empresa" />

            <div className="flex flex-col gap-8 p-6 lg:p-8">
                <PageHeader
                    title="Editar empresa"
                    description="Actualiza los datos de la empresa y de su cuenta de acceso."
                />

                <FlashMessage
                    message={flash?.error}
                    type="error"
                />

                <form
                    onSubmit={submit}
                    noValidate
                    className="w-full rounded-xl border bg-card p-8"
                >
                    {/* Información de la empresa */}
                    <section>
                        <h2 className="text-base font-semibold">
                            Información de la empresa
                        </h2>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Datos legales y ubicación de la empresa.
                        </p>

                        <div className="form-grid">
                            {field('legal_name', 'Razón social', {
                                placeholder: 'Ingresar razón social',
                            })}

                            {field('name', 'Nombre comercial', {
                                placeholder: 'Ingresar nombre',
                            })}

                            {field('tax_id', 'NIT', {
                                placeholder: '0000-000000-000-0',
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


                    {/* Acciones */}
                    <div className="mt-10 flex items-center justify-between border-t pt-6">
                        <Button
                            type="button"
                            variant="outline"
                            className="h-11 px-6"
                            asChild
                        >
                            <Link href="/companies">Cancelar</Link>
                        </Button>

                        <Button
                            type="submit"
                            disabled={processing}
                            className="h-11 bg-brand px-6 text-white hover:bg-brand-dark"
                        >
                            {processing && (
                                <LoaderCircle className="h-4 w-4 animate-spin" />
                            )}
                            Guardar cambios
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}