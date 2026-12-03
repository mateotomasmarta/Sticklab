import { Icon } from './Icon'

/**
 * Recuadro destacado con borde naranja: la consigna del paso o la pausa con texto.
 * Props: `title` (por ejemplo "Consigna del paso"), `icon` ("campaign" por defecto) y el texto como contenido.
 */
export function Callout({
  title,
  icon = 'campaign',
  className = '',
  children,
}) {
  return (
    <div
      className={`flex items-start gap-3 rounded-lg border-2 border-naranja-accion bg-dark-surface-container px-4 py-3 sm:px-5 sm:py-3.5 ${className}`}
    >
      <Icon
        name={icon}
        className="mt-0.5 shrink-0 text-[22px] text-naranja-accion"
      />
      <div className="flex flex-col gap-0.5">
        {title && (
          <span className="font-label text-label-md text-naranja-accion">
            {title}
          </span>
        )}
        <p className="font-body text-body-lg text-pretty text-dark-on-surface">
          {children}
        </p>
      </div>
    </div>
  )
}
