import { Icon } from './Icon'

/**
 * Botón primario del design system (Stitch: button-primary).
 * Con `loading` muestra un indicador girando y no se puede tocar.
 * El resto de las props (type, onClick…) van directo al <button>.
 */
export function Button({
  children,
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...buttonProps
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-verde-cesped px-6 py-3 font-label text-label-lg text-on-verde-cesped transition-colors duration-state-change ease-state-change hover:bg-dark-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:bg-verde-cesped ${className}`}
      {...buttonProps}
    >
      {loading && (
        <Icon name="progress_activity" className="animate-spin text-[20px]" />
      )}
      {children}
    </button>
  )
}
