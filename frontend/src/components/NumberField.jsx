import { Field } from './Field'
import { controlClasses } from './fieldStyles'

/**
 * Campo numérico con etiqueta, en letra monoespaciada: cantidad de jugadores, duración.
 * Props: `label`, `error`, `size` ("md" o "sm" compacto) y las de un <input> (value, onChange, min, max…).
 */
export function NumberField({
  label,
  error,
  size = 'md',
  className = '',
  ...inputProps
}) {
  return (
    <Field label={label} error={error} size={size} className={className}>
      {(controlProps) => (
        <input
          type="number"
          inputMode="numeric"
          className={`${controlClasses(size, error)} font-mono text-mono-md tabular-nums ${size === 'md' ? 'px-4' : 'px-3'}`}
          {...controlProps}
          {...inputProps}
        />
      )}
    </Field>
  )
}
