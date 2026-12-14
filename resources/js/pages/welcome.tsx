import { Head, Link, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Truck, FileText, Car, BarChart3 } from 'lucide-react';

export default function Welcome() {
    const page = usePage();
    const auth = page.props.auth as { user: null } | undefined;

    return (
        <>
            <Head title="DashBox - Sistema de Logística" />

            <div className="grid min-h-svh lg:grid-cols-[5fr_7fr]">
                {/* Panel de identidad (oculto en móvil) */}
                <aside className="hidden flex-col justify-between bg-[#10242F] px-16 py-14 text-white lg:flex">
                    <span className="text-2xl font-bold tracking-tight">
                        DASHBOX
                    </span>

                    <div className="my-auto max-w-lg">
                        <h1 className="text-6xl leading-[1.1] font-bold tracking-tight">
                            Cada envío,
                            <br />
                            en su lugar.
                        </h1>

                        <p className="mt-8 max-w-md text-lg leading-relaxed text-white/65">
                            Gestión de envíos B2B2C para empresas, gerentes y transportistas.
                        </p>
                    </div>
                </aside>

                {/* Panel principal */}
                <main className="flex flex-col items-center justify-center gap-10 bg-[#F4F7FA] px-6 py-12">
                    <span className="text-2xl font-bold tracking-tight text-[#10242F] lg:hidden">DASHBOX</span>

                    <div className="w-full max-w-3xl">
                        <div className="text-center mb-10">
                            <h2 className="text-3xl font-semibold tracking-tight text-[#10242F]">
                                Bienvenido a <span className="text-[#1B6272]">DashBox</span>
                            </h2>
                            <p className="mt-2 text-base text-slate-500 max-w-xl mx-auto">
                                Sistema integral de gestión de envíos, contratos y flotas.
                                Control total desde la asignación hasta la entrega final.
                            </p>
                        </div>

                        <div className="flex justify-center mb-4">
                            <Link href={route('login')}>
                                <Button
                                    className="w-full sm:w-[280px] h-12 bg-[#1B6272] px-8 text-base text-white hover:bg-[#164E5B]"
                                    size="lg"
                                >
                                    Ingresar al sistema
                                </Button>
                            </Link>
                        </div>

                        <div className="mt-16">
                            <h3 className="mb-6 text-lg font-semibold text-[#10242F] text-center">
                                Módulos principales
                            </h3>

                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                                <FeatureCard
                                    title="Envíos"
                                    description="Gestión completa: registro, asignación, seguimiento y entrega con prueba fotográfica."
                                    icon={<Truck className="w-5 h-5" />}
                                />
                                <FeatureCard
                                    title="Contratos"
                                    description="Administración de contratos por empresa con estados vigente, vencido y cancelado."
                                    icon={<FileText className="w-5 h-5" />}
                                />
                                <FeatureCard
                                    title="Flota"
                                    description="Vehículos, conductores y zonas. Asignación inteligente por disponibilidad y cercanía."
                                    icon={<Car className="w-5 h-5" />}
                                />
                                <FeatureCard
                                    title="Reportes"
                                    description="Historial de entregas, devoluciones y auditoría completa con exportación a Excel."
                                    icon={<BarChart3 className="w-5 h-5" />}
                                />
                            </div>
                        </div>

                        <p className="mt-12 text-center text-sm text-slate-400">
                            ¿No tienes cuenta? Contacta a tu administrador para obtener acceso.
                        </p>
                    </div>
                </main>
            </div>
        </>
    );
}

function FeatureCard({ title, description, icon }: { title: string; description: string; icon: React.ReactNode }) {
    return (
        <div className="group relative rounded-xl border border-slate-200 bg-white p-6 shadow-sm ring-1 ring-slate-200/70 transition-all duration-300 hover:shadow-md hover:ring-[#1B6272]/30 dark:border-slate-700 dark:bg-slate-800">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-[#1B6272]/10 text-[#1B6272] group-hover:bg-[#1B6272] group-hover:text-white transition-colors duration-300">
                {icon}
            </div>
            <h4 className="mb-2 font-semibold text-[#10242F] dark:text-white">{title}</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{description}</p>
        </div>
    );
}