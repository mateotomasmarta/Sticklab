import { Icon } from './Icon'

/**
 * Recuadro destacado con borde naranja: la consigna del paso o la pausa con texto.
 * Props: `title` (por ejemplo "Consigna del paso"), `icon` ("campaign" por defecto) y el texto como contenido.
 * `light`: fondo blanco y texto oscuro (modo sol del reproductor, para leerlo a pleno sol).
 */
export function Callout({
  title,
  icon = 'campaign',
  light = false,
  className = '',
  children,
}) {
  return (
    <div
      className={`flex items-start gap-3 rounded-lg border-2 border-naranja-accion px-4 py-3 sm:px-5 sm:py-3.5 ${light ? 'bg-white' : 'bg-dark-surface-container'} ${className}`}
    >
      <Icon
        name={icon}
        className={`mt-0.5 shrink-0 text-[22px] ${light ? 'text-[#C2410C]' : 'text-naranja-accion'}`}
      />
      <div className="flex flex-col gap-0.5">
        {title && (
          <span
            className={`font-label text-label-md ${light ? 'text-[#C2410C]' : 'text-naranja-accion'}`}
          >
            {title}
          </span>
        )}
        <p
          className={`font-body text-body-lg text-pretty ${light ? 'font-semibold text-[#0F1510]' : 'text-dark-on-surface'}`}
        >
          {children}
        </p>
      </div>
    </div>
  )
}
