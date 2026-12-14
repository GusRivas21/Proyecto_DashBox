import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { SelectFilter } from '@/components/ui/select-filter';
import { StatusFilter } from '@/pages/contracts/index';

interface ContractFiltersProps {
    search: string;
    setSearch: (value: string) => void;
    status: StatusFilter;
    setStatus: (value: StatusFilter) => void;
    hasFilters: boolean;
}

export default function ContractFilters({
    search,
    setSearch,
    status,
    setStatus,
    hasFilters,
}: ContractFiltersProps) {
    return (
        <div className="flex flex-wrap gap-4">
            {/* Búsqueda */}
            <div className="grid w-72 gap-1.5">
                <Label htmlFor="search" className="text-xs">
                    Buscar contrato
                </Label>
                <Input
                    id="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Título, empresa o NIT"
                />
            </div>

            {/* Estado */}
            <div className="grid w-52 gap-1.5">
                <Label htmlFor="status" className="text-xs">
                    Estado
                </Label>
                <SelectFilter
                    id="status"
                    value={status}
                    onValueChange={(value) => setStatus(value as StatusFilter)}
                    placeholder="Estado"
                >
                    <option value="all">Todos</option>
                    <option value="pending">Pendientes de inicio</option>
                    <option value="active">Vigentes</option>
                    <option value="expired">Vencidos</option>
                    <option value="cancelled">Cancelados</option>
                </SelectFilter>
            </div>
        </div>
    );
}