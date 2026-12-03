/**
 * Ícono de Material Symbols Outlined (decorativo: se oculta a lectores de pantalla).
 * Con `filled` se dibuja relleno (por ejemplo, el play del reproductor).
 */
export function Icon({ name, className = '', filled = false }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
      aria-hidden="true"
    >
      {name}
    </span>
  )
}
