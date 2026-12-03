import type { LucideIcon } from 'lucide-react';

export default function DashboardStatCard({ label, value, note, icon: Icon }: { label: string; value: number; note?: string; icon: LucideIcon }) {
    return (
        <div className="bg-card flex min-w-0 items-start gap-3 rounded-xl border p-4 xl:p-5">
            <span className="bg-brand/10 text-brand dark:text-brand-light grid size-10 shrink-0 place-items-center rounded-lg">
                <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
                <dt className="text-muted-foreground text-sm">{label}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">{new Intl.NumberFormat('es-SV').format(value)}</dd>
                {note && <p className="text-muted-foreground mt-1 text-xs">{note}</p>}
            </div>
        </div>
    );
}
