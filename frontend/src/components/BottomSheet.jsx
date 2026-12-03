import { useEffect, useId, useRef } from 'react'
import { GhostIconButton } from './GhostIconButton'

/**
 * Panel que sube desde abajo y ocupa casi toda la pantalla (para celular y tablet).
 * Usa el <dialog> del navegador: bloquea el fondo y se cierra con Escape o tocando afuera.
 * Props: `open`, `onClose`, `title` y el contenido.
 */
export function BottomSheet({ open, onClose, title, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
      className="mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-2xl rounded-t-xl border border-b-0 border-dark-outline-variant bg-dark-surface-container-low p-0 text-dark-on-surface backdrop:bg-black/60"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-dark-outline-variant px-gutter-md py-2">
          <h2 id={titleId} className="font-headline text-headline-md">
            {title}
          </h2>
          <GhostIconButton
            icon="close"
            label="Cerrar"
            size="lg"
            onClick={onClose}
          />
        </div>
        <div className="overflow-y-auto p-gutter-md pb-[calc(var(--spacing-gutter-md)+env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </dialog>
  )
}
