import { useAuthStore } from '../features/auth/authStore'

const API_BASE = import.meta.env.VITE_API_URL ?? ''

/**
 * Error de la API con los datos del ProblemDetail del backend.
 * `status` 0 significa que no hubo respuesta (sin conexión o servidor caído).
 */
export class ApiError extends Error {
  readonly status: number
  readonly title: string
  /** Errores por campo de los formularios (campo → mensaje), si los hay. */
  readonly fieldErrors: Record<string, string>

  constructor(
    status: number,
    title: string,
    detail: string,
    fieldErrors: Record<string, string> = {},
  ) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.title = title
    this.fieldErrors = fieldErrors
  }
}

type ApiFetchOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

type ProblemDetail = {
  title?: string
  detail?: string
  errors?: Record<string, string>
}

/**
 * Llama a la API del backend: agrega el token, manda y recibe JSON y convierte los errores en {@link ApiError}.
 * Si la API responde 401 con un token guardado, la sesión venció: se cierra y la app vuelve al login.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const token = useAuthStore.getState().token
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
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

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

async function readProblem(response: Response): Promise<ProblemDetail> {
  try {
    return (await response.json()) as ProblemDetail
  } catch {
    return {}
  }
}
