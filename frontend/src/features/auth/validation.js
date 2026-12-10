// Validación de los formularios de la cuenta (ingreso, registro y perfil).
// Los mensajes son los mismos que devuelve el backend (RegisterRequest, LoginRequest y los del perfil).

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const TERMS_REQUIRED =
  'Para crear la cuenta tenés que aceptar los términos y la política de privacidad.'

/** Mensaje de error del nombre, o null. */
export function nameError(name) {
  if (!name.trim()) return 'Ingresá tu nombre.'
  if (name.trim().length > 100)
    return 'El nombre puede tener hasta 100 caracteres.'
  return null
}

/** Mensaje de error del email, o null. */
export function emailError(email) {
  if (!email.trim()) return 'Ingresá tu email.'
  if (!EMAIL_PATTERN.test(email.trim())) return 'El email no es válido.'
  return null
}

/** Mensaje de error de una contraseña nueva, o null. */
export function newPasswordError(password) {
  if (!password) return 'Ingresá una contraseña.'
  if (password.length < 8 || password.length > 72)
    return 'La contraseña tiene que tener entre 8 y 72 caracteres.'
  return null
}

/** Quita los campos sin error: { campo: mensaje } solo con los que fallan. */
export function onlyErrors(errors) {
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message),
  )
}

/**
 * Devuelve los errores por campo ({ name, email, password, acceptTerms }); un objeto vacío si está todo bien.
 * En el ingreso solo se pide que no estén vacíos, para no adelantar las reglas de la contraseña.
 */
export function validateAuthForm(mode, { name, email, password, acceptTerms }) {
  if (mode === 'register')
    return onlyErrors({
      name: nameError(name),
      email: emailError(email),
      password: newPasswordError(password),
      acceptTerms: acceptTerms ? null : TERMS_REQUIRED,
    })
  return onlyErrors({
    email: emailError(email),
    password: password ? null : 'Ingresá tu contraseña.',
  })
}
