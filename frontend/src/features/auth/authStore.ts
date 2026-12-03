import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { queryClient } from '../../lib/queryClient'
import type { AuthResponse, User } from './types'

type AuthState = {
  token: string | null
  /** Fecha ISO de vencimiento del token. */
  expiresAt: string | null
  user: User | null
  /** true si la última sesión se cerró porque venció (para avisarlo en el login). */
  sessionExpired: boolean

  /** Guarda la sesión después de ingresar o registrarse. */
  startSession: (auth: AuthResponse) => void
  /** Actualiza los datos del usuario (por ejemplo, al verificar el token con /api/users/me). */
  setUser: (user: User) => void
  /** Cierre de sesión pedido por el usuario. */
  logout: () => void
  /** Cierre de sesión porque el token venció o dejó de ser válido. */
  expireSession: () => void
}

const signedOut = { token: null, expiresAt: null, user: null }

/** Estado de sesión. Token, vencimiento y usuario se guardan en localStorage. */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      ...signedOut,
      sessionExpired: false,

      startSession: (auth) =>
        set({
          token: auth.token,
          expiresAt: auth.expiresAt,
          user: auth.user,
          sessionExpired: false,
        }),

      setUser: (user) => set({ user }),

      logout: () => {
        set({ ...signedOut, sessionExpired: false })
        queryClient.clear()
      },

      expireSession: () => {
        set({ ...signedOut, sessionExpired: true })
        queryClient.clear()
      },
    }),
    {
      name: 'sticklab-auth',
      partialize: (state) => ({
        token: state.token,
        expiresAt: state.expiresAt,
        user: state.user,
      }),
    },
  ),
)

/** true si hay un token y todavía no venció según su fecha. */
export function hasValidSession(
  state: Pick<AuthState, 'token' | 'expiresAt'>,
): boolean {
  if (!state.token) return false
  if (!state.expiresAt) return true
  return new Date(state.expiresAt).getTime() > Date.now()
}
