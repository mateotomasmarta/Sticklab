type IconProps = {
  /** Nombre del ícono de Material Symbols, por ejemplo "folder_open". */
  name: string
  className?: string
}

/** Ícono de Material Symbols Outlined (decorativo: se oculta a lectores de pantalla). */
export function Icon({ name, className = '' }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      aria-hidden="true"
    >
      {name}
    </span>
  )
}
