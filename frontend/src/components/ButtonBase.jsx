import { Link } from 'react-router'
import { buttonBase } from './buttonStyles'
import { Icon } from './Icon'

// Base común de todos los botones. No se usa directo en las pantallas:
// cada estilo (PrimaryButton, AccentButton…) tiene su propio componente que le pasa sus clases.

/**
 * Dibuja un <button>, o un link de React Router si recibe `to`.
 * Muestra el ícono (o el indicador girando si `loading`) antes del texto.
 * `label` es el texto para lectores de pantalla en los botones de solo ícono.
 */
export function ButtonBase({
  to,
  icon,
  iconClassName = '',
  iconFilled = false,
  label,
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const content = (
    <>
      {loading ? (
        <Icon
          name="progress_activity"
          className={`animate-spin ${iconClassName}`}
        />
      ) : (
        icon && (
          <Icon name={icon} className={iconClassName} filled={iconFilled} />
        )
      )}
      {children}
    </>
  )

  if (to) {
    return (
      <Link
        to={to}
        aria-label={label}
        className={`${buttonBase} ${className}`}
        {...props}
      >
        {content}
      </Link>
    )
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={label}
      className={`${buttonBase} ${className}`}
      {...props}
    >
      {content}
    </button>
  )
}
