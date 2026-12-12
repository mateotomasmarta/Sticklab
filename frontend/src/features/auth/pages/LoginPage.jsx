import { useState } from 'react'
import { Icon } from '../../../components/Icon'
import { LogoFull } from '../../../components/Logo'
import { PrimaryButton } from '../../../components/PrimaryButton'
import { TextField } from '../../../components/TextField'
import { useGoogleLogin, useLogin, useRegister } from '../api'
import { useAuthStore } from '../authStore'
import { CourtBackground } from '../components/CourtBackground'
import { GoogleButton } from '../components/GoogleButton'
import { googleEnabled } from '../google'
import { TermsCheckbox } from '../components/TermsCheckbox'
import { validateAuthForm } from '../validation'

/**
 * Pantalla de ingreso y registro (Stitch: login_registro y login_registro_celular).
 * El link de abajo alterna entre "Ingresar" y "Crear cuenta" en la misma pantalla.
 * Al guardarse la sesión, GuestOnly lleva a la página que se había pedido.
 */
export function LoginPage() {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Casilla de los términos: arranca sin marcar y sin ella no se crea la cuenta.
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)

  const sessionExpired = useAuthStore((state) => state.sessionExpired)
  const login = useLogin()
  const register = useRegister()
  const google = useGoogleLogin()
  const isRegister = mode === 'register'
  const submitting = login.isPending || register.isPending || google.isPending

  const loginWithGoogle = (credential) => {
    setFormError(null)
    google.mutate(
      { credential },
      { onError: (error) => setFormError(error.message) },
    )
  }

  const switchMode = () => {
    setMode(isRegister ? 'login' : 'register')
    setErrors({})
    setFormError(null)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setFormError(null)

    const fieldErrors = validateAuthForm(mode, {
      name,
      email,
      password,
      acceptTerms,
    })
    setErrors(fieldErrors)
    if (Object.keys(fieldErrors).length > 0) return

    const onError = (error) => {
      // Errores por campo del backend debajo de cada campo; el resto, en el aviso de arriba del botón.
      if (Object.keys(error.fieldErrors ?? {}).length > 0) {
        setErrors(error.fieldErrors)
      } else {
        setFormError(error.message)
      }
    }

    if (isRegister) {
      register.mutate(
        { name: name.trim(), email: email.trim(), password, acceptTerms },
        { onError },
      )
    } else {
      login.mutate({ email: email.trim(), password }, { onError })
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden p-4 sm:p-gutter-lg">
      <CourtBackground />

      <main
        id="contenido"
        tabIndex={-1}
        className="relative z-10 flex w-full max-w-md flex-col gap-6 rounded-xl border border-dark-outline-variant bg-dark-surface-container p-6 outline-none sm:gap-gutter-lg sm:p-gutter-xl"
      >
        <header className="flex flex-col items-center gap-2 text-center sm:gap-gutter-sm">
          <h1>
            <LogoFull className="w-48 sm:w-60" />
          </h1>
          <div className="flex flex-col gap-1">
            <p className="font-body text-body-md text-pretty text-dark-on-surface-variant">
              Pizarra táctica 2D y planificación para hockey sobre patines y
              césped
            </p>
          </div>
        </header>

        {sessionExpired && (
          <div
            role="status"
            className="flex items-start gap-gutter-sm rounded-md border border-dark-outline-variant bg-dark-surface-container-high p-3 font-body text-body-md text-dark-on-surface"
          >
            <Icon name="schedule" className="text-[20px] text-dark-tertiary" />
            Tu sesión venció, ingresá de nuevo.
          </div>
        )}

        {googleEnabled && (
          <div className="flex flex-col gap-4 sm:gap-gutter-md">
            <GoogleButton
              onCredential={loginWithGoogle}
              text={isRegister ? 'signup_with' : 'continue_with'}
            />
            <div
              aria-hidden="true"
              className="flex items-center gap-gutter-sm font-body text-body-md text-dark-on-surface-variant"
            >
              <span className="h-px flex-1 bg-dark-outline-variant" />o con tu
              email
              <span className="h-px flex-1 bg-dark-outline-variant" />
            </div>
          </div>
        )}

        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 sm:gap-gutter-md"
        >
          {isRegister && (
            <TextField
              label="Nombre y apellido"
              icon="person"
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={errors.name}
              autoComplete="name"
              placeholder="Ej: Lucas Martínez"
              maxLength={100}
            />
          )}

          <TextField
            label="Correo electrónico"
            icon="mail"
            type="email"
            inputMode="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
            autoComplete="email"
            placeholder="entrenador@club.com.ar"
          />

          <TextField
            label="Contraseña"
            icon="lock"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            placeholder={
              isRegister ? 'Entre 8 y 72 caracteres' : 'Ingresá tu contraseña'
            }
          />

          {isRegister && (
            <TermsCheckbox
              checked={acceptTerms}
              onChange={(checked) => {
                setAcceptTerms(checked)
                if (checked)
                  setErrors((current) => {
                    const rest = { ...current }
                    delete rest.acceptTerms
                    return rest
                  })
              }}
              error={errors.acceptTerms}
            />
          )}

          {formError && (
            <p
              role="alert"
              className="flex items-start gap-gutter-sm rounded-md bg-dark-error-container/40 p-3 font-body text-body-md text-dark-on-error-container"
            >
              <Icon name="error" className="text-[20px] text-dark-error" />
              {formError}
            </p>
          )}

          <PrimaryButton
            type="submit"
            loading={submitting}
            className="mt-2 w-full"
          >
            {isRegister ? 'Crear cuenta' : 'Ingresar'}
          </PrimaryButton>
        </form>

        <footer className="flex items-center justify-center gap-2 border-t border-dark-outline-variant pt-2">
          <span className="font-body text-body-md text-dark-on-surface-variant">
            {isRegister ? '¿Ya tenés cuenta?' : '¿Todavía no tenés cuenta?'}
          </span>
          <button
            type="button"
            onClick={switchMode}
            className="rounded-sm px-1 font-label text-label-lg text-dark-primary hover:underline focus-visible:outline-2 focus-visible:outline-dark-primary"
          >
            {isRegister ? 'Ingresar' : 'Crear cuenta'}
          </button>
        </footer>
      </main>
    </div>
  )
}
