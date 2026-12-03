import { Field } from './Field'
import { controlClasses } from './fieldStyles'

/**
 * Desplegable con etiqueta: deporte, objetivo, intensidad.
 * Props:
 * - `label`, `error`, `size` ("md" o "sm" compacto).
 * - `options`: lista de { value, label }.
 * - `placeholder`: texto de la opción vacía (por ejemplo "Sin definir"); si no viene, no hay opción vacía.
 * - las de un <select> (value, onChange…).
 */
export function SelectField({
  label,
  error,
  size = 'md',
  options,
  placeholder,
  className = '',
  ...selectProps
}) {
  return (
    <Field label={label} error={error} size={size} className={className}>
      {(controlProps) => (
        <select
          className={`${controlClasses(size, error)} pr-10 font-body text-body-md ${size === 'md' ? 'pl-4' : 'pl-2.5'}`}
          {...controlProps}
          {...selectProps}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  )
}
