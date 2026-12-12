/** Id de cliente OAuth de Google Cloud; sin él no se muestra "Continuar con Google". */
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

/** Si el ingreso con Google está configurado. */
export const googleEnabled = Boolean(GOOGLE_CLIENT_ID)

const SCRIPT_URL = 'https://accounts.google.com/gsi/client'
let scriptPromise = null

/** Carga una sola vez la librería de Google (Google Identity Services). */
export function loadGoogle() {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => resolve(window.google)
    script.onerror = () => {
      scriptPromise = null
      script.remove()
      reject(new Error('No se pudo cargar Google'))
    }
    document.head.append(script)
  })
  return scriptPromise
}
