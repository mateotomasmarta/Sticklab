import { useEffect, useRef, useState } from 'react'
import { GOOGLE_CLIENT_ID, loadGoogle } from '../google'

/**
 * Botón oficial "Continuar con Google" (lo dibuja Google, en tema oscuro y en español).
 * Al elegir la cuenta, llama a `onCredential` con la credencial firmada que se manda al backend.
 * La librería de Google se pide recién acá, en la pantalla de ingreso.
 */
export function GoogleButton({ onCredential, text = 'continue_with' }) {
  const containerRef = useRef(null)
  const callbackRef = useRef(onCredential)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    callbackRef.current = onCredential
  })

  useEffect(() => {
    let cancelled = false
    loadGoogle()
      .then((google) => {
        const container = containerRef.current
        if (cancelled || !container) return
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => callbackRef.current(response.credential),
          ux_mode: 'popup',
          context: text === 'signup_with' ? 'signup' : 'signin',
        })
        container.replaceChildren()
        google.accounts.id.renderButton(container, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text,
          logo_alignment: 'center',
          // Google acepta hasta 400 px.
          width: Math.min(container.clientWidth, 400),
          locale: 'es-419',
        })
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [text])

  if (failed)
    return (
      <p className="text-center font-body text-body-md text-dark-on-surface-variant">
        No se pudo cargar el botón de Google. Revisá tu conexión o ingresá con
        tu email.
      </p>
    )

  // Alto fijo (el del botón grande) para que la pantalla no salte mientras carga.
  return <div ref={containerRef} className="flex h-11 w-full justify-center" />
}
