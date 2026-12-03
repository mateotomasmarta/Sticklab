/**
 * Chip de filtro (Stitch: chip-action y chip-filter-active): Todos, Césped, Patines.
 * Props: `selected` (verde cuando está activo) y las de un <button> (onClick…).
 */
export function FilterChip({ selected = false, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`inline-flex min-h-10 items-center justify-center rounded-full px-4 py-2 font-label text-label-md transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary ${
        selected
          ? 'bg-verde-cesped text-on-verde-cesped'
          : 'border border-dark-outline-variant bg-dark-surface-container-high text-dark-on-surface-variant hover:text-dark-on-surface'
      } ${className}`}
      {...props}
    />
  )
}
