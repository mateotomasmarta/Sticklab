import { useToastStore } from '../lib/toast'
import { Icon } from './Icon'

const tones = {
  success: { icon: 'check_circle', iconClass: 'text-dark-primary' },
  error: { icon: 'error', iconClass: 'text-dark-error' },
  info: { icon: 'info', iconClass: 'text-dark-tertiary' },
}

/**
 * Lugar donde aparecen los avisos de `toast` (src/lib/toast.js). Va una sola vez en la app.
 * Abajo al centro; en celular queda arriba de la barra inferior.
 */
export function Toaster() {
  const toasts = useToastStore((state) => state.toasts)
  const dismiss = useToastStore((state) => state.dismiss)

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-gutter-sm px-4 pb-[env(safe-area-inset-bottom)] lg:bottom-6"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === 'error' ? 'alert' : 'status'}
          className="pointer-events-auto flex w-full max-w-sm items-center gap-gutter-sm rounded-md border border-dark-outline-variant bg-dark-surface-container-highest py-2 pr-2 pl-3.5 shadow-lg shadow-dark-shadow/40"
        >
          <Icon
            name={tones[t.tone].icon}
            className={`text-[20px] ${tones[t.tone].iconClass}`}
          />
          <p className="flex-1 font-body text-body-md text-dark-on-surface">
            {t.message}
          </p>
          {t.action && (
            <button
              type="button"
              onClick={() => {
                dismiss(t.id)
                t.action.onClick()
              }}
              className="min-h-9 shrink-0 rounded-md px-2.5 font-label text-label-md text-dark-primary hover:bg-dark-surface-bright pointer-coarse:min-h-11"
            >
              {t.action.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Cerrar aviso"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-dark-on-surface-variant hover:bg-dark-surface-bright hover:text-dark-on-surface pointer-coarse:h-11 pointer-coarse:w-11"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        </div>
      ))}
    </div>
  )
}
