import type { ReactNode } from 'react';

export default function DashboardTable({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="bg-card min-w-0 rounded-xl border" aria-label={title}>
            <h2 className="border-b px-5 py-4 font-semibold">{title}</h2>
            {children}
        </section>
    );
}
