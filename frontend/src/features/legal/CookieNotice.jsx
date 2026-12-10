import { useState } from 'react'
import { Link } from 'react-router'
import { PrimaryButton } from '../../components/PrimaryButton'

const STORAGE_KEY = 'sticklab-cookie-notice'

function alreadySeen() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Aviso de cookies: la primera vez, abajo de todo. Solo informa (no hay nada opcional que aceptar o
 * rechazar: la app no usa cookies y lo que guarda en el navegador es necesario). "Entendido" lo cierra
 * para siempre en ese navegador. No tapa la pantalla ni bloquea la app.
 */
export function CookieNotice() {
  const [open, setOpen] = useState(() => !alreadySeen())
  if (!open) return null

  const close = () => {
    try {
      localStorage.setItem(STORAGE_KEY, '1')
    } catch {
      // Sin almacenamiento (modo privado estricto): se cierra hasta recargar.
    }
    setOpen(false)
  }

  return (
    <section
      aria-label="Aviso de cookies"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-2xl flex-col gap-3 rounded-lg border border-dark-outline-variant bg-dark-surface-container-high p-4 shadow-lg sm:flex-row sm:items-center sm:gap-gutter-md"
    >
      <p className="font-body text-body-md text-dark-on-surface">
        StickLab no usa cookies. Solo guarda en tu navegador lo necesario para
        funcionar (tu sesión y tus preferencias), sin publicidad ni seguimiento.{' '}
        <Link
          to="/privacidad#cookies"
          className="rounded-sm text-dark-primary underline focus-visible:outline-2 focus-visible:outline-dark-primary"
        >
          Más información
        </Link>
      </p>
      <PrimaryButton size="sm" onClick={close} className="shrink-0">
        Entendido
      </PrimaryButton>
    </section>
  )
}
