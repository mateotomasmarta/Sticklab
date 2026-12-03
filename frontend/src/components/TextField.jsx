import { useId, useState } from 'react'
import { Icon } from './Icon'

/**
 * Campo de texto del design system (Stitch: input-field), con etiqueta, ícono opcional y mensaje de error.
 * Si `type` es "password" agrega el botón para mostrar u ocultar la contraseña.
 * El resto de las props (value, onChange, autoComplete…) van directo al <input>.
 */
export function TextField({
  label,
  icon,
  error,
  type = 'text',
  ...inputProps
}) {
  const id = useId()
  const errorId = `${id}-error`
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'

  const border = error
    ? 'border-dark-error focus:border-dark-error focus:ring-dark-error'
    : 'border-dark-outline-variant focus:border-verde-cesped focus:ring-verde-cesped'
  const padding = `${icon ? 'pl-11' : 'pl-4'} ${isPassword ? 'pr-12' : 'pr-4'}`

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="font-label text-label-md text-dark-on-surface"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        {icon && (
          <Icon
            name={icon}
            className="pointer-events-none absolute left-3.5 text-[20px] text-dark-on-surface-variant"
          />
        )}
        <input
          id={id}
          type={isPassword && showPassword ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`min-h-12 w-full rounded-md border bg-dark-surface-container-low py-3 font-body text-body-md text-dark-on-surface placeholder:text-dark-outline focus:ring-1 focus:outline-none ${border} ${padding}`}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={
              showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
            }
            className="absolute right-2 flex h-10 w-10 items-center justify-center rounded-md text-dark-on-surface-variant hover:text-dark-on-surface"
          >
            <Icon
              name={showPassword ? 'visibility_off' : 'visibility'}
              className="text-[20px]"
            />
          </button>
        )}
      </div>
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
