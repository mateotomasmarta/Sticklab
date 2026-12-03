import { useEffect, useId, useRef } from 'react'
import { ButtonBase } from './ButtonBase'
import { textButtonSizes } from './buttonStyles'
import { SecondaryButton } from './SecondaryButton'

/**
 * Ventana de confirmación (usa el <dialog> del navegador: bloquea el fondo y se cierra con Escape).
 * Props:
 * - `open`, `onCancel`, `onConfirm`.
 * - `title`, `children` (el texto), `confirmLabel` ("Eliminar"…), `cancelLabel` ("Cancelar" por defecto).
 * - `danger`: el botón de confirmar va en rojo. `loading`: mientras se hace la acción.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancelar',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const { box } = textButtonSizes.md

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Escape: el navegador lo cierra; avisamos para que el estado quede igual.
      onCancel={(event) => {
        event.preventDefault()
        if (!loading) onCancel()
      }}
      // Tocar afuera (el fondo oscuro) también cancela.
      onClick={(event) => {
        if (event.target === dialogRef.current && !loading) onCancel()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-dark-outline-variant bg-dark-surface-container p-0 text-dark-on-surface backdrop:bg-black/60"
    >
      <div className="flex flex-col gap-gutter-md p-gutter-lg">
        <h2 id={titleId} className="font-headline text-headline-md">
          {title}
        </h2>
        <div className="font-body text-body-lg text-pretty text-dark-on-surface-variant">
          {children}
        </div>
        <div className="flex flex-col-reverse gap-gutter-sm pt-gutter-sm sm:flex-row sm:justify-end">
          <SecondaryButton onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </SecondaryButton>
          <ButtonBase
            onClick={onConfirm}
            loading={loading}
            className={`${box} ${
              danger
                ? 'bg-dark-error-container text-dark-on-error-container hover:bg-dark-error hover:text-dark-on-error'
                : 'bg-verde-cesped text-on-verde-cesped hover:bg-dark-primary'
            }`}
            iconClassName="text-[20px]"
          >
            {confirmLabel}
          </ButtonBase>
        </div>
      </div>
    </dialog>
  )
}
