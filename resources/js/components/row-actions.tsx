import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { Eye, Pencil, RotateCcw, Trash2, X } from 'lucide-react';

type Action = 'delete' | 'activate';

export default function RowActions({
    viewHref,
    editHref,
    deleteHref,
    activateHref,
    confirmTitle = '¿Confirmar eliminación?',
    confirmMessage = '¿Estás seguro de que deseas eliminar este registro?',
    confirmButtonText = 'Confirmar',
    activateTitle = '¿Confirmar activación?',
    activateMessage = '¿Estás seguro de que deseas activar este registro?',
    activateButtonText = 'Activar',
}: {
    viewHref?: string;
    editHref?: string;
    deleteHref?: string;
    activateHref?: string;
    confirmTitle?: string;
    confirmMessage?: string;
    confirmButtonText?: string;
    activateTitle?: string;
    activateMessage?: string;
    activateButtonText?: string;
}) {
    const [action, setAction] = useState<Action | null>(null);
    const [processing, setProcessing] = useState(false);

    const isOpen = action !== null;
    const isActivate = action === 'activate';

    const title = isActivate ? activateTitle : confirmTitle;
    const message = isActivate ? activateMessage : confirmMessage;
    const buttonText = isActivate ? activateButtonText : confirmButtonText;

    const close = () => {
        if (!processing) setAction(null);
    };

    const handleConfirm = () => {
        if (processing || !action) return;

        const href = isActivate ? activateHref : deleteHref;
        if (!href) return;

        const options = {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onSuccess: () => setAction(null),
            onFinish: () => setProcessing(false),
        };

        if (isActivate) {
            router.patch(href, {}, options);
        } else {
            router.delete(href, options);
        }
    };

    return (
        <>
            <div className="flex items-center gap-1">
                {viewHref && (
                    <Link
                        href={viewHref}
                        className="icon-action"
                        title="Consultar"
                        aria-label="Consultar"
                    >
                        <Eye className="h-4 w-4" />
                    </Link>
                )}

                {editHref && (
                    <Link
                        href={editHref}
                        className="icon-action"
                        title="Actualizar"
                        aria-label="Actualizar"
                    >
                        <Pencil className="h-4 w-4" />
                    </Link>
                )}

                {deleteHref && (
                    <button
                        type="button"
                        className="icon-action-danger"
                        title="Dar de baja"
                        aria-label="Dar de baja"
                        onClick={() => setAction('delete')}
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                )}

                {activateHref && (
                    <button
                        type="button"
                        className="icon-action"
                        title="Activar"
                        aria-label="Activar"
                        onClick={() => setAction('activate')}
                    >
                        <RotateCcw className="h-4 w-4" />
                    </button>
                )}
            </div>

            {isOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) close();
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="confirm-title"
                        aria-describedby="confirm-description"
                        className="w-full max-w-md rounded-md border bg-card p-5 shadow-xl"
                    >
                        {/* Encabezado */}
                        <div className="flex items-start justify-between gap-4">
                            <h2
                                id="confirm-title"
                                className="text-base font-semibold"
                            >
                                {title}
                            </h2>

                            <button
                                type="button"
                                onClick={close}
                                disabled={processing}
                                className="text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                                aria-label="Cerrar"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Descripción */}
                        <p
                            id="confirm-description"
                            className="mt-3 text-sm leading-relaxed text-muted-foreground"
                        >
                            {message}
                        </p>

                        {/* Botones */}
                        <div className="mt-5 flex items-center gap-2">
                            <button
                                type="button"
                                disabled={processing}
                                onClick={close}
                                className="h-9 rounded-md border bg-background px-3 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                disabled={processing}
                                onClick={handleConfirm}
                                className={`h-9 rounded-md px-3 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                                    isActivate
                                        ? 'bg-brand hover:bg-brand-dark'
                                        : 'bg-red-600 hover:bg-red-700'
                                }`}
                            >
                                {processing ? 'Procesando...' : buttonText}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}