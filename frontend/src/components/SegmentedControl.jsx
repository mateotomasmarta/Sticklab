import { Icon } from './Icon'

const sizes = {
  sm: 'min-h-9 gap-1 px-3 py-1 text-label-sm pointer-coarse:min-h-11',
  md: 'min-h-9 gap-1.5 px-3.5 py-1.5 text-label-md pointer-coarse:min-h-11',
  lg: 'min-h-10 gap-2 px-5 py-2 text-label-md',
}

/**
 * Selector de una opción entre pocas, en forma de píldora: Césped / Patines, Video / Paso a paso.
 * Props:
 * - `label`: qué se elige (lo leen los lectores de pantalla).
 * - `options`: lista de { value, label, icon? }.
 * - `value` y `onChange(value)`: la opción elegida.
 * - `size`: "sm", "md" o "lg". `fullWidth`: ocupa todo el ancho, con opciones iguales.
 */
export function SegmentedControl({
  label,
  options,
  value,
  onChange,
  size = 'md',
  fullWidth = false,
  className = '',
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`${fullWidth ? 'grid w-full' : 'inline-flex'} rounded-full border border-dark-outline-variant bg-dark-surface-container-high p-1 ${className}`}
      style={
        fullWidth
          ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {options.map((option) => {
        const selected = option.value === value

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={`inline-flex items-center justify-center rounded-full text-center font-label leading-tight transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-dark-primary ${sizes[size]} ${
              selected
                ? 'bg-verde-cesped text-on-verde-cesped'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            {option.icon && <Icon name={option.icon} className="text-[18px]" />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
