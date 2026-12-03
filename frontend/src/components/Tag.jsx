const variants = {
  // Objetivo del ejercicio ("Pase"), minutos totales de la sesión.
  soft: 'bg-dark-primary-container text-dark-on-primary-container',
  // Deporte en el reproductor ("Césped").
  solid: 'bg-verde-cesped text-on-verde-cesped',
}

/**
 * Etiqueta chica en forma de píldora, que no se toca.
 * Props: `variant` ("soft" o "solid") y `mono` (letra monoespaciada para números: "55 min total").
 */
export function Tag({
  variant = 'soft',
  mono = false,
  className = '',
  children,
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 ${
        mono
          ? 'font-mono text-mono-sm tabular-nums'
          : 'font-label text-label-md'
      } ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  )
}
