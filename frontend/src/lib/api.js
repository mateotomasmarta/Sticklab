import { useAuthStore } from '../features/auth/authStore'

// En producción, la dirección del backend, por ejemplo https://sticklab-api.onrender.com
// (sin /api; si trae barra al final se le saca). En desarrollo va vacía y pasa por el proxy de Vite.
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

/**
 * Error de la API con los datos del ProblemDetail del backend.
 * `status` 0 significa que no hubo respuesta (sin conexión o servidor caído).
 */
export class ApiError extends Error {
  constructor(status, title, detail, fieldErrors = {}) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.title = title
    // Errores por campo de los formularios (campo → mensaje), si los hay.
    this.fieldErrors = fieldErrors
  }
}

/**
 * Llama a la API del backend: agrega el token, manda y recibe JSON y convierte los errores en {@link ApiError}.
 * Si la API responde 401 con un token guardado, la sesión venció: se cierra y la app vuelve al login.
 */
export async function apiFetch(path, options = {}) {
  const token = useAuthStore.getState().token
  const headers = { Accept: 'application/json' }

  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError')
      throw error
    throw new ApiError(
      0,
      'Sin conexión',
      'No pudimos conectarnos con el servidor. Revisá tu conexión y probá de nuevo.',
    )
  }

  if (response.status === 401 && token) {
    useAuthStore.getState().expireSession()
  }

  if (!response.ok) {
    const problem = await readProblem(response)
    throw new ApiError(
      response.status,
      problem.title ?? 'Error',
      problem.detail ??
        'Ocurrió un error inesperado. Probá de nuevo en unos minutos.',
      problem.errors,
    )
  }

  if (response.status === 204) return undefined
  return await response.json()
}

async function readProblem(response) {
  try {
    return await response.json()
  } catch {
    return {}
  }
}
