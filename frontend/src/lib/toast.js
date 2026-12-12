import { create } from 'zustand'

// Avisos flotantes ("Ejercicio duplicado", errores). Se muestran con el componente Toaster.

const DURATION_MS = 4000
// Con botón ("Deshacer") dura más, para que dé tiempo a tocarlo.
const ACTION_DURATION_MS = 8000
let nextId = 1

export const useToastStore = create((set) => ({
  toasts: [],
  dismiss: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}))

function show(message, tone, { action } = {}) {
  const id = nextId++
  useToastStore.setState((state) => ({
    // Como mucho 3 a la vez: el más viejo se va.
    toasts: [...state.toasts.slice(-2), { id, message, tone, action }],
  }))
  setTimeout(
    () => useToastStore.getState().dismiss(id),
    action ? ACTION_DURATION_MS : DURATION_MS,
  )
}

/**
 * Muestra un aviso: toast.success('Ejercicio duplicado'), toast.error(error.message) o toast.info(…).
 * Opcional, un botón: toast.success('Ejercicio quitado', { action: { label: 'Deshacer', onClick } }).
 */
export const toast = {
  success: (message, options) => show(message, 'success', options),
  error: (message, options) => show(message, 'error', options),
  info: (message, options) => show(message, 'info', options),
}
