import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

export interface Column<T> {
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
    // Las rayas y el hover se aplican a las filas (no al tbody)
    const tbodyClassName = cn(
        'divide-y',
        striped && '[&>tr:nth-child(even)]:bg-muted/40',
        hoverable && '[&>tr:hover]:bg-muted/60',
    );

    return (
        <div className={cn('overflow-hidden rounded-xl border bg-card', className)}>
            <div className="overflow-x-auto">
                <table className="data-table w-full">
                    <thead className="border-y bg-muted text-xs text-muted-foreground">
                        <tr>
                            {columns.map((column) => (
                                <th
                                    key={column.key}
                                    scope="col"
                                    className={cn('px-6 py-3 text-left font-semibold', column.headerClassName)}
                                >
                                    {column.header}
                                </th>
                            ))}
                        </tr>
                    </thead>

                    <tbody className={tbodyClassName}>
                        {data.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length} className="empty py-12 text-center">
                                    <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                                        <p className="font-medium">{emptyMessage}</p>
                                        {emptyDescription && (
                                            <p className="text-sm text-muted-foreground">{emptyDescription}</p>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            data.map((row, index) => (
                                <tr key={keyExtractor(row)}>
                                    {columns.map((column) => (
                                        <td key={column.key} className={cn('px-6 py-4', column.className)}>
                                            {column.render
                                                ? column.render(row, index)
                                                : String((row as Record<string, unknown>)[column.key] ?? '')}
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