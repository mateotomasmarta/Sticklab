// Validación de los formularios de ingreso y registro.
// Los mensajes son los mismos que devuelve el backend (RegisterRequest y LoginRequest).

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Devuelve los errores por campo ({ name, email, password }); un objeto vacío si está todo bien.
 * En el ingreso solo se pide que no estén vacíos, para no adelantar las reglas de la contraseña.
 */
export function validateAuthForm(mode, { name, email, password }) {
  const errors = {}

  if (mode === 'register') {
    if (!name.trim()) errors.name = 'Ingresá tu nombre.'
    else if (name.trim().length > 100)
      errors.name = 'El nombre puede tener hasta 100 caracteres.'
  }

  if (!email.trim()) errors.email = 'Ingresá tu email.'
  else if (!EMAIL_PATTERN.test(email.trim()))
    errors.email = 'El email no es válido.'

  if (mode === 'register') {
    if (!password) errors.password = 'Ingresá una contraseña.'
    else if (password.length < 8 || password.length > 72)
      errors.password = 'La contraseña tiene que tener entre 8 y 72 caracteres.'
  } else if (!password) {
    errors.password = 'Ingresá tu contraseña.'
  }

  return errors
}
