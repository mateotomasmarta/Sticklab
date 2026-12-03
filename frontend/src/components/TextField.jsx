import { useState } from 'react'
import { Field } from './Field'
import { controlClasses } from './fieldStyles'
import { Icon } from './Icon'

/**
 * Campo de texto del design system (Stitch: input-field), con etiqueta, ícono opcional y mensaje de error.
 * Si `type` es "password" agrega el botón para mostrar u ocultar la contraseña.
 * Props: `label`, `icon`, `error`, `size` ("md" o "sm" compacto) y las de un <input> (value, onChange…).
 */
export function TextField({
  label,
  icon,
  error,
  size = 'md',
  type = 'text',
  className = '',
  ...inputProps
}) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const padding = `${icon ? 'pl-11' : size === 'md' ? 'pl-4' : 'pl-3'} ${isPassword ? 'pr-12' : size === 'md' ? 'pr-4' : 'pr-3'}`

  return (
    <Field label={label} error={error} size={size} className={className}>
      {(controlProps) => (
        <div className="relative flex items-center">
          {icon && (
            <Icon
              name={icon}
              className="pointer-events-none absolute left-3.5 text-[20px] text-dark-on-surface-variant"
            />
          )}
          <input
            type={isPassword && showPassword ? 'text' : type}
            className={`${controlClasses(size, error)} ${padding} font-body text-body-md`}
            {...controlProps}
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
      )}
    </Field>
  )
}
