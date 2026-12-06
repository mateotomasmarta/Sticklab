import { useEffect, useId, useRef } from 'react'
import { GhostIconButton } from './GhostIconButton'

/**
 * Ventana centrada con título y botón de cerrar (para PC; en celular se usa BottomSheet).
 * Usa el <dialog> del navegador: bloquea el fondo y se cierra con Escape o tocando afuera.
 * Props: `open`, `onClose`, `title`, `className` (ancho máximo, por defecto max-w-3xl) y el contenido.
 */
export function Dialog({
  open,
  onClose,
  title,
  className = 'max-w-3xl',
  children,
}) {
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
      className={`m-auto max-h-[85dvh] w-[calc(100%-2rem)] rounded-xl border border-dark-outline-variant bg-dark-surface-container p-0 text-dark-on-surface backdrop:bg-black/60 ${className}`}
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-dark-outline-variant px-gutter-lg py-2">
          <h2 id={titleId} className="font-headline text-headline-md">
            {title}
          </h2>
          <GhostIconButton icon="close" label="Cerrar" onClick={onClose} />
        </div>
        <div className="overflow-y-auto p-gutter-lg">{children}</div>
      </div>
    </dialog>
  )
}
