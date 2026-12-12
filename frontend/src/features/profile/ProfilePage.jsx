import { useState } from 'react'
import { Link } from 'react-router'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { PrimaryButton } from '../../components/PrimaryButton'
import { SecondaryButton } from '../../components/SecondaryButton'
import { TextField } from '../../components/TextField'
import { toast } from '../../lib/toast'
import {
  useChangeEmail,
  useChangePassword,
  useDeleteAccount,
  useUpdateProfile,
} from '../auth/api'
import { useAuthStore } from '../auth/authStore'
import { useCurrentUser } from '../auth/useCurrentUser'
import {
  emailError,
  nameError,
  newPasswordError,
  onlyErrors,
} from '../auth/validation'
import { useExercises } from '../exercises/api'
import { useSessions } from '../sessions/api'

/**
 * /perfil: la cuenta del usuario. Tus datos (nombre), email y contraseña (los dos piden la contraseña
 * actual), cerrar sesión, links a los textos legales y, al final, dar de baja la cuenta.
 * Una cuenta creada con Google no tiene contraseña: puede crearla, el email no se cambia hasta tenerla
 * y la baja se confirma escribiendo el email.
 */
export function ProfilePage() {
  return (
    <div className="flex flex-col gap-gutter-lg p-page-margin lg:p-section">
      <h1 className="font-display text-display-lg-mobile text-dark-on-surface sm:text-display-lg">
        Perfil
      </h1>
      <div className="flex max-w-2xl flex-col gap-gutter-lg">
        <NameSection />
        <EmailSection />
        <PasswordSection />
        <SessionSection />
        <DeleteSection />
      </div>
    </div>
  )
}

function ProfileSection({ id, title, description, children }) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-gutter-md rounded-lg border border-dark-outline-variant bg-dark-surface-container p-gutter-md sm:p-gutter-lg"
    >
      <div className="flex flex-col gap-1">
        <h2
          id={id}
          className="font-headline text-headline-md text-dark-on-surface"
        >
          {title}
        </h2>
        {description && (
          <p className="font-body text-body-md text-dark-on-surface-variant">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  )
}

/** Si la cuenta tiene contraseña (las sesiones guardadas antes de Google no traen el dato: sí tienen). */
function useHasPassword() {
  return useCurrentUser().hasPassword !== false
}

/** Errores del backend: por campo debajo de cada uno; el resto, en un aviso. */
function handleApiError(error, setErrors) {
  if (Object.keys(error.fieldErrors ?? {}).length > 0)
    setErrors(error.fieldErrors)
  else toast.error(error.message)
}

function NameSection() {
  const user = useCurrentUser()
  const [name, setName] = useState(user.name)
  const [errors, setErrors] = useState({})
  const update = useUpdateProfile()

  const submit = (event) => {
    event.preventDefault()
    const found = onlyErrors({ name: nameError(name) })
    setErrors(found)
    if (Object.keys(found).length) return
    update.mutate(
      { name: name.trim() },
      {
        onSuccess: () => toast.success('Guardamos tu nombre.'),
        onError: (error) => handleApiError(error, setErrors),
      },
    )
  }

  return (
    <ProfileSection id="perfil-datos" title="Tus datos">
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-gutter-md"
      >
        <TextField
          label="Nombre y apellido"
          icon="person"
          size="sm"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
          autoComplete="name"
          maxLength={100}
        />
        <PrimaryButton
          type="submit"
          size="sm"
          loading={update.isPending}
          disabled={name.trim() === user.name}
          className="self-start"
        >
          Guardar nombre
        </PrimaryButton>
      </form>
    </ProfileSection>
  )
}

function EmailSection() {
  const user = useCurrentUser()
  const hasPassword = useHasPassword()
  const [email, setEmail] = useState(user.email)
  const [currentPassword, setCurrentPassword] = useState('')
  const [errors, setErrors] = useState({})
  const change = useChangeEmail()

  const submit = (event) => {
    event.preventDefault()
    const found = onlyErrors({
      email: emailError(email),
      currentPassword: currentPassword ? null : 'Ingresá tu contraseña actual.',
    })
    setErrors(found)
    if (Object.keys(found).length) return
    change.mutate(
      { email: email.trim(), currentPassword },
      {
        onSuccess: (saved) => {
          setEmail(saved.email)
          setCurrentPassword('')
          toast.success('Cambiamos tu email.')
        },
        onError: (error) => handleApiError(error, setErrors),
      },
    )
  }

  if (!hasPassword)
    return (
      <ProfileSection
        id="perfil-email"
        title="Email"
        description="Es el de tu cuenta de Google. Para cambiarlo, primero creá una contraseña."
      >
        <p className="flex items-center gap-gutter-sm font-body text-body-lg text-dark-on-surface">
          <Icon
            name="mail"
            className="text-[20px] text-dark-on-surface-variant"
          />
          {user.email}
        </p>
      </ProfileSection>
    )

  return (
    <ProfileSection
      id="perfil-email"
      title="Email"
      description={
        user.google
          ? 'Ingresás con este email y tu contraseña, o con Google. Para cambiarlo te pedimos tu contraseña.'
          : 'Es con el que ingresás. Para cambiarlo te pedimos tu contraseña.'
      }
    >
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-gutter-md"
      >
        <TextField
          label="Email"
          icon="mail"
          size="sm"
          type="email"
          inputMode="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          autoComplete="email"
        />
        <TextField
          label="Contraseña actual"
          icon="lock"
          size="sm"
          type="password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          error={errors.currentPassword}
          autoComplete="current-password"
        />
        <PrimaryButton
          type="submit"
          size="sm"
          loading={change.isPending}
          disabled={email.trim().toLowerCase() === user.email}
          className="self-start"
        >
          Cambiar email
        </PrimaryButton>
      </form>
    </ProfileSection>
  )
}

function PasswordSection() {
  const hasPassword = useHasPassword()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [errors, setErrors] = useState({})
  const change = useChangePassword()

  const submit = (event) => {
    event.preventDefault()
    const found = onlyErrors({
      currentPassword:
        !hasPassword || currentPassword
          ? null
          : 'Ingresá tu contraseña actual.',
      newPassword: newPasswordError(newPassword),
    })
    setErrors(found)
    if (Object.keys(found).length) return
    change.mutate(
      hasPassword ? { currentPassword, newPassword } : { newPassword },
      {
        onSuccess: () => {
          setCurrentPassword('')
          setNewPassword('')
          toast.success(
            hasPassword
              ? 'Cambiamos tu contraseña.'
              : 'Creaste tu contraseña. Ya podés ingresar también con tu email.',
          )
        },
        onError: (error) => handleApiError(error, setErrors),
      },
    )
  }

  return (
    <ProfileSection
      id="perfil-contrasena"
      title="Contraseña"
      description={
        hasPassword
          ? undefined
          : 'Ingresás con Google. Creá una contraseña para poder ingresar también con tu email.'
      }
    >
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-gutter-md"
      >
        {hasPassword && (
          <TextField
            label="Contraseña actual"
            icon="lock"
            size="sm"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            error={errors.currentPassword}
            autoComplete="current-password"
          />
        )}
        <TextField
          label={hasPassword ? 'Contraseña nueva' : 'Contraseña'}
          icon="key"
          size="sm"
          type="password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          error={errors.newPassword}
          autoComplete="new-password"
          placeholder="Entre 8 y 72 caracteres"
        />
        <PrimaryButton
          type="submit"
          size="sm"
          loading={change.isPending}
          className="self-start"
        >
          {hasPassword ? 'Cambiar contraseña' : 'Crear contraseña'}
        </PrimaryButton>
      </form>
    </ProfileSection>
  )
}

function SessionSection() {
  const logout = useAuthStore((state) => state.logout)
  return (
    <ProfileSection id="perfil-sesion" title="Sesión y privacidad">
      <ul className="flex flex-col gap-2 font-body text-body-md">
        <li>
          <Link
            to="/privacidad"
            className="rounded-sm text-dark-primary underline focus-visible:outline-2 focus-visible:outline-dark-primary"
          >
            Política de privacidad y cookies
          </Link>
        </li>
        <li>
          <Link
            to="/terminos"
            className="rounded-sm text-dark-primary underline focus-visible:outline-2 focus-visible:outline-dark-primary"
          >
            Términos y condiciones
          </Link>
        </li>
      </ul>
      {/* Sin sesión, RequireAuth lleva a /ingresar. */}
      <SecondaryButton
        size="sm"
        icon="logout"
        onClick={logout}
        className="self-start"
      >
        Cerrar sesión
      </SecondaryButton>
    </ProfileSection>
  )
}

/**
 * Dar de baja: dice qué se borra, que no se puede deshacer, y pide la contraseña (o, en una cuenta
 * solo con Google, escribir el email).
 */
function DeleteSection() {
  const hasPassword = useHasPassword()
  const [open, setOpen] = useState(false)
  // La contraseña o, sin contraseña, el email.
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const remove = useDeleteAccount()
  const exercises = useExercises({})
  const sessions = useSessions()

  // "3 ejercicios", "1 sesión"; mientras carga, "tus ejercicios".
  const count = (query, one, many) => {
    if (!query.data) return `tus ${many}`
    const total = query.data.length
    return `${total} ${total === 1 ? one : many}`
  }

  const close = () => {
    setOpen(false)
    setPassword('')
    setError(null)
  }

  const confirm = () => {
    if (!password.trim()) {
      setError(
        hasPassword
          ? 'Ingresá tu contraseña.'
          : 'Escribí el email de tu cuenta.',
      )
      return
    }
    remove.mutate(hasPassword ? { password } : { email: password.trim() }, {
      onSuccess: () => toast.success('Diste de baja tu cuenta.'),
      onError: (apiError) => {
        const field = hasPassword ? 'password' : 'email'
        if (apiError.fieldErrors?.[field]) setError(apiError.fieldErrors[field])
        else setError(apiError.message)
      },
    })
  }

  return (
    <ProfileSection
      id="perfil-baja"
      title="Dar de baja la cuenta"
      description="Se borran tu cuenta, tus ejercicios y tus sesiones. No se puede deshacer."
    >
      <SecondaryButton
        size="sm"
        icon="delete_forever"
        onClick={() => setOpen(true)}
        className="self-start text-dark-error!"
      >
        Dar de baja la cuenta
      </SecondaryButton>

      <ConfirmDialog
        open={open}
        danger
        title="¿Dar de baja tu cuenta?"
        confirmLabel="Dar de baja"
        loading={remove.isPending}
        onCancel={close}
        onConfirm={confirm}
      >
        <div className="flex flex-col gap-gutter-md">
          <p>
            Se borran para siempre tu cuenta,{' '}
            {count(exercises, 'ejercicio', 'ejercicios')} y{' '}
            {count(sessions, 'sesión', 'sesiones')}. No se puede deshacer: si
            querés guardar algo, exportalo antes.
          </p>
          <p className="flex items-start gap-2 text-body-md">
            <Icon name="info" className="text-[20px] text-dark-tertiary" />
            {hasPassword
              ? 'Para confirmar, ingresá tu contraseña.'
              : 'Para confirmar, escribí el email de tu cuenta.'}
          </p>
          <TextField
            label={hasPassword ? 'Contraseña' : 'Email'}
            icon={hasPassword ? 'lock' : 'mail'}
            size="sm"
            type={hasPassword ? 'password' : 'email'}
            inputMode={hasPassword ? undefined : 'email'}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              setError(null)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') confirm()
            }}
            error={error}
            autoComplete={hasPassword ? 'current-password' : 'off'}
          />
        </div>
      </ConfirmDialog>
    </ProfileSection>
  )
}
