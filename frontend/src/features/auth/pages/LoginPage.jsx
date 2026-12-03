import { PlaceholderPage } from '../../../components/PlaceholderPage'
import { useAuthStore } from '../authStore'

// PROVISORIO: la pantalla real (formularios de ingreso y registro) se arma en la tarea 1.4.
export function LoginPage() {
  const sessionExpired = useAuthStore((state) => state.sessionExpired)

  return (
    <PlaceholderPage
      title="Ingresar"
      icon="login"
      message={
        sessionExpired
          ? 'Tu sesión venció, ingresá de nuevo.'
          : 'Esta pantalla se arma en la tarea 1.4.'
      }
    />
  )
}
