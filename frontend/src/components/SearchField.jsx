import { Icon } from './Icon'

/**
 * Buscador con lupa (Stitch: input-field-icon, variante search). No tiene etiqueta visible:
 * `label` es el texto para lectores de pantalla. El resto de las props van al <input> (value, onChange, placeholder…).
 */
export function SearchField({ label, className = '', ...inputProps }) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <Icon
        name="search"
        className="pointer-events-none absolute left-3.5 text-[20px] text-dark-on-surface-variant"
      />
      <input
        type="search"
        aria-label={label}
        className="min-h-12 w-full rounded-md border border-dark-outline-variant bg-dark-surface-container-low py-3 pr-4 pl-11 font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:border-verde-cesped focus:ring-1 focus:ring-verde-cesped focus:outline-none"
        {...inputProps}
      />
    </div>
  )
}
