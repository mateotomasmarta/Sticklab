import { useEffect, useId, useRef, useState } from 'react'
import { PrimaryButton } from '../../../components/PrimaryButton'
import { SecondaryButton } from '../../../components/SecondaryButton'
import { toast } from '../../../lib/toast'
import { useAcceptTerms } from '../api'
import { useAuthStore } from '../authStore'
import { TermsCheckbox } from './TermsCheckbox'

/**
 * Para las cuentas que no aceptaron la versión vigente de los términos (las de antes, o si cambian):
 * ventana que no se puede cerrar con la casilla sin marcar. "Aceptar y seguir" o "Cerrar sesión".
 */
export function TermsGate() {
  const dialogRef = useRef(null)
  const titleId = useId()
  const [checked, setChecked] = useState(false)
  const [error, setError] = useState(null)
  const accept = useAcceptTerms()
  const logout = useAuthStore((state) => state.logout)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  const submit = () => {
    if (!checked) {
      setError(
        'Para seguir tenés que aceptar los términos y la política de privacidad.',
      )
      return
    }
    accept.mutate(undefined, {
      onError: (apiError) => toast.error(apiError.message),
    })
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Escape no la cierra: hay que aceptar o cerrar sesión.
      onCancel={(event) => event.preventDefault()}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-dark-outline-variant bg-dark-surface-container p-0 text-dark-on-surface backdrop:bg-black/70"
    >
      <div className="flex flex-col gap-gutter-md p-gutter-lg">
        <h2 id={titleId} className="font-headline text-headline-md">
          Actualizamos los términos
        </h2>
        <p className="font-body text-body-lg text-pretty text-dark-on-surface-variant">
          Para seguir usando StickLab, leé y aceptá los términos y condiciones y
          la política de privacidad.
        </p>
        <TermsCheckbox
          checked={checked}
          onChange={(value) => {
            setChecked(value)
            if (value) setError(null)
          }}
          error={error}
        />
        <div className="flex flex-col-reverse gap-gutter-sm pt-gutter-sm sm:flex-row sm:justify-end">
          <SecondaryButton onClick={logout} disabled={accept.isPending}>
            Cerrar sesión
          </SecondaryButton>
          <PrimaryButton onClick={submit} loading={accept.isPending}>
            Aceptar y seguir
          </PrimaryButton>
        </div>
      </div>
    </dialog>
  )
}
