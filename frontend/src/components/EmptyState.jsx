import { Icon } from './Icon'

/**
 * Caja punteada para cuando no hay nada que mostrar: biblioteca vacía, sin resultados, error al cargar.
 * Props: `icon`, `title`, `message` y, como contenido, el botón que corresponda.
 */
export function EmptyState({ icon, title, message, children }) {
  return (
    <div className="flex flex-col items-center justify-center gap-gutter-sm rounded-lg border border-dashed border-dark-outline-variant bg-dark-surface-container-low px-gutter-lg py-section text-center">
      <Icon name={icon} className="text-[40px] text-dark-outline" />
      <h2 className="font-title text-title-lg text-dark-on-surface">{title}</h2>
      <p className="max-w-sm font-body text-body-md text-pretty text-dark-on-surface-variant">
        {message}
      </p>
      {children && <div className="pt-gutter-sm">{children}</div>}
    </div>
  )
}
