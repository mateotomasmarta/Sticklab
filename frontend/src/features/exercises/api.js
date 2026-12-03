import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'

export const exercisesQueryKey = ['exercises']

/**
 * Listado resumido de ejercicios del usuario, filtrado por el backend.
 * `filters`: { q, sport, objective, category } (los vacíos no se mandan).
 * Mientras llega un listado nuevo se sigue mostrando el anterior (no parpadea al tipear).
 */
export function useExercises(filters) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value)
  }
  const query = params.toString()

  return useQuery({
    queryKey: [...exercisesQueryKey, 'list', query],
    queryFn: ({ signal }) =>
      apiFetch(`/api/exercises${query ? `?${query}` : ''}`, { signal }),
    placeholderData: keepPreviousData,
  })
}

/** Duplica un ejercicio ("Título (copia)") y actualiza el listado. */
export function useDuplicateExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id) =>
      apiFetch(`/api/exercises/${id}/duplicate`, { method: 'POST' }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: exercisesQueryKey }),
  })
}

/** Elimina un ejercicio para siempre (también lo quita de las sesiones) y actualiza el listado. */
export function useDeleteExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id) => apiFetch(`/api/exercises/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: exercisesQueryKey })
      // Las sesiones cambian sus totales si tenían este ejercicio.
      queryClient.invalidateQueries({ queryKey: ['training-sessions'] })
    },
  })
}

/** Un ejercicio completo (ficha, animación y miniatura). */
export function useExercise(id) {
  return useQuery({
    queryKey: [...exercisesQueryKey, 'detail', id],
    queryFn: ({ signal }) => apiFetch(`/api/exercises/${id}`, { signal }),
    enabled: Boolean(id),
  })
}

/**
 * Guarda un ejercicio: lo crea si no tiene `id` (POST) o lo reemplaza (PUT).
 * `mutate({ id, body })`. Al terminar deja el ejercicio guardado en la caché y actualiza el listado.
 */
export function useSaveExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, body }) =>
      id
        ? apiFetch(`/api/exercises/${id}`, { method: 'PUT', body })
        : apiFetch('/api/exercises', { method: 'POST', body }),
    onSuccess: (exercise) => {
      queryClient.setQueryData(
        [...exercisesQueryKey, 'detail', exercise.id],
        exercise,
      )
      queryClient.invalidateQueries({
        queryKey: [...exercisesQueryKey, 'list'],
      })
    },
  })
}
