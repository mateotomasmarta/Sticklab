/** Tipos de la API de cuentas (ver CLAUDE.md, sección Backend). */

export type User = {
  id: string
  name: string
  email: string
}

export type AuthResponse = {
  token: string
  /** Fecha ISO de vencimiento del token. */
  expiresAt: string
  user: User
}

export type LoginRequest = {
  email: string
  password: string
}

export type RegisterRequest = {
  name: string
  email: string
  password: string
}
