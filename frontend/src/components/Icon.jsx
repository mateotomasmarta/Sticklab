/** Ícono de Material Symbols Outlined (decorativo: se oculta a lectores de pantalla). */
export function Icon({ name, className = '' }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      aria-hidden="true"
    >
      {name}
    </span>
  )
}
