const sizeLabel: Record<string, string> = {
    small: 'Pequeño',
    medium: 'Mediano',
    large: 'Grande',
};

const cargoLabel: Record<string, string> = {
    fragile: 'Frágil',
    neutral: 'Neutro',
    heavy: 'Pesado',
};

const statusLabel: Record<string, string> = {
    registered: 'Pendiente',
    assigned: 'Asignado',
    in_transit: 'En camino',
    delivered: 'Entregado',
    returned: 'Devuelto',
    cancelled: 'Cancelado',
};

const statusClass: Record<string, string> = {
    registered: 'text-amber-700 dark:text-amber-400',
    assigned: 'text-blue-700 dark:text-blue-400',
    in_transit: 'text-blue-700 dark:text-blue-400',
    delivered: 'text-green-700 dark:text-green-400',
    returned: 'text-muted-foreground',
    cancelled: 'text-red-700 dark:text-red-400',
};

const date = (d: string) => d.split('-').reverse().join('/');

export const ShipmentFormatters = {
    size: (size: string) => sizeLabel[size] ?? size,
    cargo: (cargo: string) => cargoLabel[cargo] ?? cargo,
    status: {
        label: (status: string) => statusLabel[status] ?? status,
        className: (status: string) => statusClass[status] ?? '',
    },
    date: (d: string) => date(d),
};