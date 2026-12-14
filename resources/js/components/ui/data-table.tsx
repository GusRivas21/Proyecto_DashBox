import { cn } from '@/lib/utils';
import { ReactNode, useMemo } from 'react';

interface Column<T> {
    key: string;
    header: string;
    render?: (row: T, index: number) => ReactNode;
    className?: string;
    headerClassName?: string;
}

interface DataTableProps<T> {
    data: T[];
    columns: Column<T>[];
    keyExtractor: (row: T) => string | number;
    emptyMessage?: string;
    emptyDescription?: string;
    className?: string;
    striped?: boolean;
    hoverable?: boolean;
}

export default function DataTable<T>({
    data,
    columns,
    keyExtractor,
    emptyMessage = 'No hay datos disponibles',
    emptyDescription,
    className,
    striped = true,
    hoverable = true,
}: DataTableProps<T>) {
    const emptyContent = useMemo(() => (
        <tr>
            <td colSpan={columns.length} className="empty py-12 text-center">
                <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                    <p className="font-medium">{emptyMessage}</p>
                    {emptyDescription && <p className="text-sm text-muted-foreground">{emptyDescription}</p>}
                </div>
            </td>
        </tr>
    ), [emptyMessage, emptyDescription, columns.length]);

    const tbodyClassName = cn(
        'divide-y divide-muted/20',
        striped && 'even:bg-muted/20',
        hoverable && 'hover:bg-muted/30'
    );

    const emptyRow = (
        <tr>
            <td colSpan={columns.length} className="empty py-12 text-center">
                <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                    <p className="font-medium">{emptyMessage}</p>
                    {emptyDescription && <p className="text-sm text-muted-foreground">{emptyDescription}</p>}
                </div>
            </td>
        </tr>
    );

    return (
        <div className={cn('rounded-xl border bg-card overflow-hidden', className)}>
            <div className="overflow-x-auto">
                <table className="data-table w-full">
                    <thead className="border-y bg-muted/40 text-xs text-muted-foreground">
                        <tr>
                            {columns.map((column) => (
                                <th
                                    key={column.key}
                                    scope="col"
                                    className={cn('px-3 py-3 font-semibold text-left', column.headerClassName)}
                                >
                                    {column.header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className={tbodyClassName}>
                        {data.length === 0 ? (
                            emptyRow
                        ) : (
                            data.map((row, index) => (
                                <tr key={keyExtractor(row)}>
                                    {columns.map((column) => (
                                        <td key={column.key} className={cn('px-3 py-3', column.className)}>
                                            {column.render ? column.render(row, index) : String((row as Record<string, unknown>)[column.key] ?? '')}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}