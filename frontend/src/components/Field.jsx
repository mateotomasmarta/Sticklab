import { useId } from 'react'
import { labelClasses } from './fieldStyles'
import { Icon } from './Icon'

// Base común de los campos de formulario (TextField, SelectField, NumberField, TextArea).
// Dos tamaños: "md" como en el login (48px) y "sm" compacto como en la ficha del editor (40px).

/**
 * Etiqueta + control + mensaje de error, conectados para los lectores de pantalla.
 * `children` es una función que recibe las props a poner en el control: (controlProps) => <input {...controlProps} />.
 */
export function Field({ label, error, size = 'md', className = '', children }) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div
      className={`flex flex-col ${size === 'md' ? 'gap-1.5' : 'gap-1'} ${className}`}
    >
      <label htmlFor={id} className={labelClasses[size]}>
        {label}
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && (
        <p
          id={errorId}
          className="flex items-center gap-1 font-body text-body-md text-dark-error"
        >
          <Icon name="error" className="text-[16px]" />
          {error}
        </p>
      )}
    </div>
  )
}
