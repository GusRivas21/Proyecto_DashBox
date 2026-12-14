import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SelectFilter } from '@/components/ui/select-filter';
import { DatePicker } from '@/components/ui/date-picker';
import { useState, useMemo } from 'react';
import useListFilters from '@/hooks/use-list-filters';
import { StatusFilter } from '@/pages/shipments/index';

interface ShipmentFiltersProps {
    filters: {
        search: string;
        status: StatusFilter;
        date_from: string;
        date_to: string;
    };
    errors?: { date_from?: string; date_to?: string };
    search: string;
    setSearch: (value: string) => void;
    status: StatusFilter;
    setStatus: (value: StatusFilter) => void;
    hasFilters: boolean;
}

export default function ShipmentFilters({
    search,
    setSearch,
    status,
    setStatus,
    hasFilters,
    errors,
    filters,
}: ShipmentFiltersProps) {
    const [dateFrom, setDateFrom] = useState(filters?.date_from || '');
    const [dateTo, setDateTo] = useState(filters?.date_to || '');
    const invalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);

    const dateQuery = useMemo(
        () => ({ date_from: dateFrom || undefined, date_to: dateTo || undefined }),
        [dateFrom, dateTo],
    );

    const { search: _search, setSearch: _setSearch, status: _status, setStatus: _setStatus, hasFilters: _hasFilters } = useListFilters<StatusFilter>(
        '/shipments',
        { search, status },
        'status',
        {
            query: dateQuery,
            enabled: !invalidRange,
        }
    );

    return (
        <div className="flex flex-wrap items-start gap-4">
            <div className="grid w-full gap-1.5 sm:w-64">
                <Label htmlFor="search" className="text-xs">
                    Buscar envío
                </Label>
                <Input
                    id="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Destinatario, tamaño o naturaleza"
                />
            </div>

            <SelectFilter
                id="status"
                label="Estado"
                value={status}
                onValueChange={(value) => setStatus(value as StatusFilter)}
                placeholder="Estado"
            >
                <option value="all">Todos</option>
                <option value="registered">Pendientes</option>
                <option value="assigned">Asignados</option>
                <option value="in_transit">En camino</option>
                <option value="delivered">Entregados</option>
                <option value="returned">Devueltos</option>
                <option value="cancelled">Cancelados</option>
            </SelectFilter>

            <div className="w-full sm:w-40">
                <DatePicker
                    label="Fecha de registro desde"
                    value={dateFrom}
                    onChange={setDateFrom}
                    invalid={invalidRange}
                    error={errors?.date_from}
                />
            </div>

            <div className="w-full sm:w-40">
                <DatePicker
                    label="Fecha de registro hasta"
                    value={dateTo}
                    onChange={setDateTo}
                    invalid={invalidRange}
                    error={invalidRange ? 'La fecha final debe ser igual o posterior a la inicial.' : errors?.date_to}
                />
            </div>
        </div>
    );
}