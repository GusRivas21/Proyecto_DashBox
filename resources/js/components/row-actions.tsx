
import { Link, router } from '@inertiajs/react';
import { useId, useState } from 'react';
import { Ban, Eye, Pencil, RotateCcw, Trash2, Truck, X } from 'lucide-react';

type Action = 'delete' | 'activate' | 'cancel';

type RowActionsProps = {
    viewHref?: string;
    editHref?: string;
    deleteHref?: string;
    deleteDisabled?: boolean;
    deleteDisabledReason?: string;
    deleteIcon?: 'trash' | 'truck';
    activateHref?: string;
    cancelHref?: string;

    confirmTitle?: string;
    confirmMessage?: string;
    confirmButtonText?: string;

    activateTitle?: string;
    activateMessage?: string;
    activateButtonText?: string;

    cancelTitle?: string;
    cancelMessage?: string;
    cancelButtonText?: string;
};

export default function RowActions({
    viewHref,
    editHref,
    deleteHref,
    deleteDisabled = false,
    deleteDisabledReason,
    deleteIcon = 'trash',
    activateHref,
    cancelHref,

    confirmTitle = '¿Confirmar eliminación?',
    confirmMessage = '¿Estás seguro de que deseas eliminar este registro?',
    confirmButtonText = 'Confirmar',

    activateTitle = '¿Confirmar activación?',
    activateMessage = '¿Estás seguro de que deseas activar este registro?',
    activateButtonText = 'Activar',

    cancelTitle = '¿Confirmar cancelación?',
    cancelMessage = '¿Estás seguro de que deseas cancelar este registro?',
    cancelButtonText = 'Confirmar cancelación',
}: RowActionsProps) {
    const [action, setAction] = useState<Action | null>(null);
    const [processing, setProcessing] = useState(false);

    const titleId = useId();
    const descriptionId = useId();

    const isOpen = action !== null;
    const isActivate = action === 'activate';

    const actionConfig = {
        delete: {
            href: deleteHref,
            title: confirmTitle,
            message: confirmMessage,
            buttonText: confirmButtonText,
        },

        activate: {
            href: activateHref,
            title: activateTitle,
            message: activateMessage,
            buttonText: activateButtonText,
        },

        cancel: {
            href: cancelHref,
            title: cancelTitle,
            message: cancelMessage,
            buttonText: cancelButtonText,
        },
    };

    const currentAction = action
        ? actionConfig[action]
        : null;

    const close = () => {
        if (!processing) {
            setAction(null);
        }
    };

    const handleConfirm = () => {
        if (processing || !action || !currentAction?.href) {
            return;
        }

        const href = currentAction.href;

        const options = {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onSuccess: () => setAction(null),
            onFinish: () => setProcessing(false),
        };

        if (action === 'delete') {
            router.delete(href, options);
        } else {
            router.patch(href, {}, options);
        }
    };

    return (
        <>
            <div className="flex items-center gap-1">

                {/* Consultar */}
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

                {/* Editar */}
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

                {/* Eliminar */}
                {deleteHref && (
                    <button
                        type="button"
                        className="icon-action-danger disabled:cursor-not-allowed disabled:opacity-40"
                        title={deleteDisabled ? (deleteDisabledReason ?? 'No se puede dar de baja') : 'Dar de baja'}
                        aria-label={deleteDisabled ? (deleteDisabledReason ?? 'No se puede dar de baja') : 'Dar de baja'}
                        disabled={deleteDisabled}
                        onClick={() => setAction('delete')}
                    >
                        {deleteIcon === 'truck' ? (
                            <span className="relative inline-flex h-4 w-4 items-center justify-center">
                                <Truck className="h-4 w-4" />
                                <X className="absolute -right-1 -bottom-1 h-2.5 w-2.5 rounded-full bg-background text-destructive" strokeWidth={3} />
                            </span>
                        ) : <Trash2 className="h-4 w-4" />}
                    </button>
                )}

                {/* Activar */}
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

                {/* Cancelar */}
                {cancelHref && (
                    <button
                        type="button"
                        className="icon-action-danger"
                        title="Cancelar registro"
                        aria-label="Cancelar registro"
                        onClick={() => setAction('cancel')}
                    >
                        <Ban className="h-4 w-4" />
                    </button>
                )}
            </div>

            {/* Modal de confirmación */}
            {isOpen && currentAction && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            close();
                        }
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={titleId}
                        aria-describedby={descriptionId}
                        className="w-full max-w-md rounded-md border bg-card p-5 shadow-xl"
                    >
                        {/* Encabezado */}
                        <div className="flex items-start justify-between gap-4">
                            <h2
                                id={titleId}
                                className="text-base font-semibold"
                            >
                                {currentAction.title}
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
                            id={descriptionId}
                            className="mt-3 text-sm leading-relaxed text-muted-foreground"
                        >
                            {currentAction.message}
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
                                {processing
                                    ? 'Procesando...'
                                    : currentAction.buttonText}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
