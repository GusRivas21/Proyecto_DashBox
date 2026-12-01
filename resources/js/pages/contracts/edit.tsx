
import { Head, Link, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import type { FormEvent } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';

type CompanyOption = {
    id: number;
    name: string;
    tax_id: string;
};

type ContractForm = {
    company_id: string;
    title: string;
    description: string;
    amount: string;
    payment_frequency: string;
    start_date: string;
    end_date: string;
};

type ContractData = {
    id: number;
    contract_number: string;
    company_id: number;
    title: string;
    description: string | null;
    amount: string;
    payment_frequency: string;
    start_date: string;
    end_date: string;
};

type Props = {
    companies: CompanyOption[];
    contract: ContractData;
};

const selectClass =
    'h-11 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40';

export default function EditContract({ companies, contract }: Props) {
    const title = 'Editar contrato';

    const {
        data,
        setData,
        put,
        processing,
        errors,
    } = useForm<ContractForm>({
        company_id: companies.some(
            (c) => c.id === contract.company_id
        )
            ? String(contract.company_id)
            : '',
        title: contract.title,
        description: contract.description ?? '',
        amount: contract.amount,
        payment_frequency: contract.payment_frequency,
        start_date: contract.start_date,
        end_date: contract.end_date,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        put(`/contracts/${contract.id}`);
    };

    const required = (
        <span className="text-destructive">*</span>
    );

    return (
        <AppLayout
            breadcrumbs={[
                {
                    title: 'Contratos',
                    href: '/contracts',
                },
                {
                    title,
                    href: `/contracts/${contract.id}/edit`,
                },
            ]}
        >
            <Head title={title} />

            <div className="flex flex-col gap-8 p-6 lg:p-8">

                {/* Encabezado */}
                <div>
                    <p className="text-[11px] font-semibold tracking-widest text-[#1B6272] uppercase dark:text-[#A9C6D3]">
                        Administración general
                    </p>

                    <h1 className="mt-1 text-2xl font-bold tracking-tight">
                        {title}
                    </h1>

                    <p className="mt-1 text-sm text-muted-foreground">
                        Modifica la información del contrato {contract.contract_number}.
                    </p>
                </div>

                <form
                    onSubmit={submit}
                    noValidate
                    className="w-full rounded-xl border bg-card p-6 lg:p-8"
                >
                    {/* Información general */}
                    <h2 className="text-base font-semibold">
                        Información general
                    </h2>

                    <p className="mt-1 text-sm text-muted-foreground">
                        Identifica la empresa y el servicio contratado.
                    </p>

                    <div className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-2">

                        {/* Empresa */}
                        <div className="grid content-start gap-2">
                            <Label htmlFor="company_id">
                                Empresa {required}
                            </Label>

                            <select
                                id="company_id"
                                value={data.company_id}
                                onChange={(e) =>
                                    setData('company_id', e.target.value)
                                }
                                aria-invalid={!!errors.company_id}
                                className={selectClass}
                            >
                                <option value="">
                                    Selecciona una empresa
                                </option>

                                {companies.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.tax_id})
                                    </option>
                                ))}
                            </select>

                            <InputError message={errors.company_id} />
                        </div>

                        {/* Título */}
                        <div className="grid content-start gap-2">
                            <Label htmlFor="title">
                                Título del contrato {required}
                            </Label>

                            <Input
                                id="title"
                                value={data.title}
                                maxLength={150}
                                placeholder="Ej. Prestación de servicios"
                                onChange={(e) =>
                                    setData('title', e.target.value)
                                }
                                aria-invalid={!!errors.title}
                                className="h-11"
                            />

                            <InputError message={errors.title} />
                        </div>

                        {/* Descripción */}
                        <div className="grid content-start gap-2 md:col-span-2">
                            <Label htmlFor="description">
                                Descripción del contrato
                            </Label>

                            <textarea
                                id="description"
                                rows={4}
                                maxLength={2000}
                                value={data.description}
                                placeholder="Describe los servicios y condiciones acordadas..."
                                onChange={(e) =>
                                    setData('description', e.target.value)
                                }
                                aria-invalid={!!errors.description}
                                className="w-full resize-y rounded-md border bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                            />

                            <InputError message={errors.description} />
                        </div>
                    </div>

                    {/* Condiciones económicas */}
                    <div className="mt-8 border-t pt-6">
                        <h2 className="text-base font-semibold">
                            Condiciones económicas
                        </h2>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Establece el valor total y la modalidad de pago.
                        </p>

                        <div className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-2">

                            {/* Monto */}
                            <div className="grid content-start gap-2">
                                <Label htmlFor="amount">
                                    Monto total (USD) {required}
                                </Label>

                                <Input
                                    id="amount"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    value={data.amount}
                                    placeholder="0.00"
                                    onChange={(e) =>
                                        setData('amount', e.target.value)
                                    }
                                    aria-invalid={!!errors.amount}
                                    className="h-11"
                                />

                                <InputError message={errors.amount} />
                            </div>

                            {/* Frecuencia de pago */}
                            <div className="grid content-start gap-2">
                                <Label htmlFor="payment_frequency">
                                    Frecuencia de pago {required}
                                </Label>

                                <select
                                    id="payment_frequency"
                                    value={data.payment_frequency}
                                    onChange={(e) =>
                                        setData(
                                            'payment_frequency',
                                            e.target.value
                                        )
                                    }
                                    aria-invalid={!!errors.payment_frequency}
                                    className={selectClass}
                                >
                                    <option value="single">
                                        Pago único
                                    </option>

                                    <option value="monthly">
                                        Mensual
                                    </option>

                                    <option value="quarterly">
                                        Trimestral
                                    </option>

                                    <option value="annual">
                                        Anual
                                    </option>
                                </select>

                                <InputError
                                    message={errors.payment_frequency}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Vigencia contractual */}
                    <div className="mt-8 border-t pt-6">
                        <h2 className="text-base font-semibold">
                            Vigencia contractual
                        </h2>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Define el período de duración del contrato.
                        </p>

                        <div className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-2">

                            {/* Fecha de inicio */}
                            <div className="grid content-start gap-2">
                                <Label htmlFor="start_date">
                                    Fecha de inicio {required}
                                </Label>

                                <Input
                                    id="start_date"
                                    type="date"
                                    value={data.start_date}
                                    onChange={(e) =>
                                        setData('start_date', e.target.value)
                                    }
                                    aria-invalid={!!errors.start_date}
                                    className="h-11"
                                />

                                <InputError message={errors.start_date} />
                            </div>

                            {/* Fecha de vencimiento */}
                            <div className="grid content-start gap-2">
                                <Label htmlFor="end_date">
                                    Fecha de vencimiento {required}
                                </Label>

                                <Input
                                    id="end_date"
                                    type="date"
                                    min={data.start_date || undefined}
                                    value={data.end_date}
                                    onChange={(e) =>
                                        setData('end_date', e.target.value)
                                    }
                                    aria-invalid={!!errors.end_date}
                                    className="h-11"
                                />

                                <InputError message={errors.end_date} />
                            </div>
                        </div>
                    </div>

                    {/* Información */}
                    <div className="mt-6 rounded-lg border bg-muted/40 p-4">
                        <p className="text-xs text-muted-foreground">
                            El estado del contrato se determina automáticamente
                            según sus fechas de vigencia. Una vez iniciada su
                            vigencia, no podrá ser modificado ni eliminado,
                            únicamente cancelado mientras esté vigente.
                        </p>
                    </div>

                    {/* Botones */}
                    <div className="mt-8 flex items-center justify-between border-t pt-6">
                        <Button
                            type="button"
                            variant="outline"
                            className="h-11 px-6"
                            asChild
                        >
                            <Link href="/contracts">
                                Volver
                            </Link>
                        </Button>

                        <Button
                            type="submit"
                            disabled={processing}
                            className="h-11 bg-[#1B6272] px-6 text-white hover:bg-[#164E5B]"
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
