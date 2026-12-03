import { Field } from './Field'
import { controlClasses } from './fieldStyles'

/**
 * Texto de varias líneas con etiqueta: materiales, descripción.
 * Props: `label`, `error`, `size` ("md" o "sm" compacto), `rows` (3 por defecto) y las de un <textarea>.
 */
export function TextArea({
  label,
  error,
  size = 'md',
  rows = 3,
  className = '',
  ...textareaProps
}) {
  return (
    <Field label={label} error={error} size={size} className={className}>
      {(controlProps) => (
        <textarea
          rows={rows}
          className={`${controlClasses(size, error)} min-h-0 resize-y font-body text-body-md ${size === 'md' ? 'px-4' : 'px-3'}`}
          {...controlProps}
          {...textareaProps}
        />
      )}
    </Field>
  )
}
