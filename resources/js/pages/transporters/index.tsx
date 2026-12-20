import { Head, Link, usePage } from '@inertiajs/react';
import { Pencil, Search, Trash2, Truck, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import FlashMessage from '@/components/flash-message';
import ManagerOnly from '@/components/transporters/manager-only';
import DataTable, { type Column } from '@/components/ui/data-table';
import { SelectFilter } from '@/components/ui/select-filter';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';

type Transporter = {
    id: number;
    first_name: string;
    last_name: string;
    national_id: string;
    license_number: string;
    phone: string | null;
    zone: string | null;
    manager: string | null;
    vehicle: string | null;
    deleted_at: string | null;
};

type StatusFilter = 'all' | 'active' | 'inactive';

export default function TransportersIndex({ transporters, canCreate }: { transporters: Transporter[]; canCreate: boolean }) {
    const { flash } = usePage<{ flash?: { success?: string | null } }>().props;
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState<StatusFilter>('all');
    const [selected, setSelected] = useState<Transporter | null>(null);
    const [notice, setNotice] = useState('');

    const filtered = useMemo(() => {
        const query = search.trim().toLocaleLowerCase('es');

        return transporters.filter((transporter) => {
            const isActive = transporter.deleted_at === null;
            const matchesStatus = status === 'all' || (status === 'active' ? isActive : !isActive);
            const searchable = [
                transporter.first_name,
                transporter.last_name,
                transporter.national_id,
                transporter.license_number,
                transporter.zone,
                transporter.manager,
            ]
                .join(' ')
                .toLocaleLowerCase('es');

            return matchesStatus && (!query || searchable.includes(query));
        });
    }, [search, status, transporters]);

    const activeCount = transporters.filter((transporter) => transporter.deleted_at === null).length;
    const inactiveCount = transporters.length - activeCount;
    const hasFilters = search.trim() !== '' || status !== 'all';

    const confirmDeactivation = () => {
        if (!selected) return;
        setNotice(`Vista previa: la baja de ${selected.first_name} ${selected.last_name} no se ejecutó. El registro continúa sin cambios.`);
        setSelected(null);
    };

    const columns: Column<Transporter>[] = [
        {
            key: 'name',
            header: 'Transportista',
            render: (t) => (
                <div>
                    <div className="font-semibold">{t.first_name} {t.last_name}</div>
                    <div className="text-xs text-muted-foreground">Lic. {t.license_number}</div>
                </div>
            ),
        },
        {
            key: 'national_id',
            header: 'Documento',
            className: 'text-muted-foreground',
        },
        {
            key: 'contact',
            header: 'Contacto',
            render: (t) => (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    {t.phone ?? '—'}
                </div>
            ),
        },
        {
            key: 'zone',
            header: 'Zona / Gerente',
            render: (t) => (
                <div>
                    <div className="text-sm font-medium">{t.zone ?? '—'}</div>
                    <div className="text-xs text-muted-foreground">{t.manager ?? '—'}</div>
                </div>
            ),
        },
        {
            key: 'vehicle',
            header: 'Vehículo',
            render: (t) => (
                <span className="inline-flex items-center gap-1.5 text-sm">
                    {t.vehicle && <Truck className="size-3.5 text-muted-foreground" />}
                    {t.vehicle ?? 'Sin asignar'}
                </span>
            ),
        },
        {
            key: 'active',
            header: 'Estado',
            render: (t) => {
                const active = t.deleted_at === null;
                return (
                    <span
                        className={
                            active
                                ? 'inline-flex items-center gap-1.5 rounded-md bg-green-500/10 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-400'
                                : 'inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground'
                        }
                    >
                        <span
                            className={
                                active ? 'size-1.5 rounded-full bg-green-600' : 'size-1.5 rounded-full bg-muted-foreground'
                            }
                        />
                        {active ? 'Activo' : 'Inactivo'}
                    </span>
                );
            },
        },
        {
            key: 'actions',
            header: 'Acciones',
            headerClassName: 'w-24',
            render: (t) => {
                const active = t.deleted_at === null;
                return active ? (
                    <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="icon" className="size-8" title="Editar transportista">
                            <Link href={`/transporters/${t.id}/edit`} aria-label={`Editar a ${t.first_name} ${t.last_name}`}>
                                <Pencil className="size-4" />
                            </Link>
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 text-destructive hover:text-destructive"
                            title="Vista previa de baja"
                            aria-label={`Vista previa de baja de ${t.first_name} ${t.last_name}`}
                            onClick={() => setSelected(t)}
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                ) : null;
            },
        },
    ];

    return (
        <AppLayout breadcrumbs={[{ title: 'Transportistas', href: '/transporters' }]}>
            <ManagerOnly>
                <Head title="Transportistas" />

                <div className="flex flex-col gap-10 p-6 lg:gap-12 lg:p-10">
                    {/* Encabezado */}
                    <header className="flex flex-wrap items-end justify-between gap-4">
                        <div className="space-y-2">
                            <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-primary uppercase">
                                <span className="size-1.5 rounded-full bg-primary" />
                                Mi zona
                            </p>
                            <h1 className="text-4xl font-bold tracking-tight">
                                Transportistas<span className="text-primary">.</span>
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Consultá y editá los transportistas de tu zona.
                            </p>
                        </div>
                        {canCreate && (
                            <Button asChild variant="brand" size="md">
                                <Link href="/transporters/create">
                                    Registrar transportista
                                </Link>
                            </Button>
                        )}
                    </header>

                    <FlashMessage message={flash?.success} type="success" />

                    {notice && (
                        <div
                            role="status"
                            className="flex items-start justify-between gap-4 rounded-lg border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100"
                        >
                            <p>{notice}</p>
                            <button
                                type="button"
                                onClick={() => setNotice('')}
                                aria-label="Cerrar mensaje"
                                className="shrink-0 rounded p-1 hover:bg-amber-100 dark:hover:bg-amber-900"
                            >
                                <X className="size-4" />
                            </button>
                        </div>
                    )}

                    {/* Directorio */}
                    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
                        <div className="space-y-1 px-6 pt-8">
                            <div className="flex items-center gap-2">
                                <h2 className="text-base font-semibold">Directorio de transportistas</h2>
                                <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                    {transporters.length}
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {activeCount} activos · {inactiveCount} inactivos
                            </p>
                        </div>

                        {/* Filtros */}
                        <div className="flex flex-wrap items-center justify-between gap-4 px-6 pt-6 pb-6">
                            <div className="relative w-full max-w-sm">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    id="search"
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Nombre, documento, licencia…"
                                    aria-label="Buscar transportista por nombre, documento o licencia"
                                    className="h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
                                />
                            </div>

                            <div className="w-full sm:w-64 [&_select]:w-full">
                                <SelectFilter
                                    id="transporter-status"
                                    label="Estado"
                                    value={status}
                                    onValueChange={(value) => setStatus(value as StatusFilter)}
                                >
                                    <option value="all">Todos</option>
                                    <option value="active">Activos</option>
                                    <option value="inactive">Inactivos</option>
                                </SelectFilter>
                            </div>
                        </div>

                        {/* Tabla */}
                        <DataTable
                            data={filtered}
                            columns={columns}
                            keyExtractor={(t) => t.id}
                            emptyMessage={
                                hasFilters ? 'No se encontraron transportistas con esos filtros.' : 'Aún no hay transportistas registrados.'
                            }
                            emptyDescription={hasFilters ? 'Intenta ajustar los términos de búsqueda.' : 'Crea tu primer transportista para comenzar.'}
                            className="rounded-none border-0"
                        />

                        {/* Pie */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-xs text-muted-foreground">
                            <span>
                                Mostrando <strong className="text-foreground">{filtered.length}</strong> de{' '}
                                <strong className="text-foreground">{transporters.length}</strong>{' '}
                                {transporters.length === 1 ? 'transportista' : 'transportistas'}
                            </span>
                        </div>
                    </section>
                </div>

                {selected && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) setSelected(null);
                        }}
                    >
                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="deactivation-title"
                            aria-describedby="deactivation-description"
                            className="bg-card w-full max-w-md rounded-xl border p-6 shadow-2xl"
                        >
                            <div className="flex items-start gap-4">
                                <div className="rounded-full bg-amber-100 p-3 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                                    <Trash2 className="size-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h2 id="deactivation-title" className="text-lg font-semibold">
                                        ¿Dar de baja al transportista?
                                    </h2>
                                    <p className="mt-1 text-sm font-medium">
                                        {selected.first_name} {selected.last_name}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelected(null)}
                                    className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md p-1.5"
                                    aria-label="Cerrar"
                                >
                                    <X className="size-4" />
                                </button>
                            </div>
                            <p id="deactivation-description" className="text-muted-foreground mt-4 text-sm leading-relaxed">
                                Al darlo de baja, dejaría de aparecer entre los transportistas activos. Su registro debe conservarse mediante baja
                                lógica.
                            </p>
                            <p className="bg-muted/70 text-muted-foreground mt-3 rounded-md px-3 py-2 text-xs leading-relaxed">
                                Vista previa: confirmar aquí no ejecuta una operación ni cambia el estado del registro.
                            </p>
                            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setSelected(null)}
                                    className="bg-background hover:bg-muted h-10 rounded-md border px-4 text-sm font-medium transition"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    onClick={confirmDeactivation}
                                    className="h-10 rounded-md bg-red-600 px-4 text-sm font-medium text-white transition hover:bg-red-700"
                                >
                                    Confirmar baja (vista previa)
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </ManagerOnly>
        </AppLayout>
    );
}
