const money = new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' });
const date = (d: string) => d.split('-').reverse().join('/');

const frequencyLabel: Record<string, string> = {
    single: 'Pago único',
    monthly: 'Mensual',
    quarterly: 'Trimestral',
    annual: 'Anual',
};

const stateLabel: Record<string, string> = {
    pending: 'Pendiente de inicio',
    active: 'Vigente',
    expired: 'Vencido',
    cancelled: 'Cancelado',
};

const stateClass: Record<string, string> = {
    pending: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400',
    active: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400',
    expired: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
    cancelled: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400',
};

export const MoneyFormatter = {
    format: (amount: string | number) => money.format(Number(amount)),
};

export const DateFormatter = {
    format: (d: string) => date(d),
};

export const FrequencyFormatter = {
    format: (freq: string) => frequencyLabel[freq] ?? freq,
};

export const StatusFormatter = {
    label: (status: string) => stateLabel[status] ?? status,
    className: (status: string) => stateClass[status] ?? '',
};