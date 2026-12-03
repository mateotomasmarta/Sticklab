/**
 * Recuadro con borde y esquinas redondeadas (Stitch: card-action): tarjetas de ejercicios, paneles.
 * Props: `as` (etiqueta HTML, "div" por defecto; por ejemplo "article" o "li") y las de ese elemento.
 */
export function Card({ as: Tag = 'div', className = '', ...props }) {
  return (
    <Tag
      className={`rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3.5 sm:p-4 ${className}`}
      {...props}
    />
  )
}
