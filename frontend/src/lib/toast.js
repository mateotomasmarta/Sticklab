import { create } from 'zustand'

// Avisos flotantes ("Ejercicio duplicado", errores). Se muestran con el componente Toaster.

const DURATION_MS = 4000
let nextId = 1

export const useToastStore = create((set) => ({
  toasts: [],
  dismiss: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}))

function show(message, tone) {
  const id = nextId++
  useToastStore.setState((state) => ({
    // Como mucho 3 a la vez: el más viejo se va.
    toasts: [...state.toasts.slice(-2), { id, message, tone }],
  }))
  setTimeout(() => useToastStore.getState().dismiss(id), DURATION_MS)
}

/** Muestra un aviso: toast.success('Ejercicio duplicado') o toast.error(error.message). */
export const toast = {
  success: (message) => show(message, 'success'),
  error: (message) => show(message, 'error'),
}
