import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'

export const sessionsQueryKey = ['training-sessions']
const listKey = [...sessionsQueryKey, 'list']
export const sessionDetailKey = (id) => [...sessionsQueryKey, 'detail', id]
const detailKey = sessionDetailKey
const updateMutationKey = [...sessionsQueryKey, 'update']

/** Listado resumido de sesiones (cantidad de ejercicios y minutos totales), por fecha. */
export function useSessions() {
  return useQuery({
    queryKey: listKey,
    queryFn: ({ signal }) => apiFetch('/api/training-sessions', { signal }),
  })
}

/** Una sesión con sus ejercicios en orden. */
export function useSession(id) {
  return useQuery({
    queryKey: detailKey(id),
    queryFn: ({ signal }) =>
      apiFetch(`/api/training-sessions/${id}`, { signal }),
    enabled: Boolean(id),
  })
}

/** Cuerpo del PUT/POST a partir de una sesión completa (la de la API o una modificada). */
export function toRequest(session) {
  return {
    title: session.title,
    date: session.date || null,
    sport: session.sport || null,
    category: session.category || null,
    exerciseIds: session.exercises.map((exercise) => exercise.id),
  }
}

/** Crea una sesión vacía con sus datos. Devuelve la sesión creada. */
export function useCreateSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body) =>
      apiFetch('/api/training-sessions', { method: 'POST', body }),
    onSuccess: (session) => {
      queryClient.setQueryData(detailKey(session.id), session)
      queryClient.invalidateQueries({ queryKey: listKey })
    },
  })
}

/**
 * Reemplaza una sesión (datos y lista de ejercicios). `mutate(sesiónCompleta)`.
 * Optimista: la caché cambia al instante; si el servidor falla, vuelve a como estaba.
 * Con varios cambios seguidos, recién al terminar el último se vuelve a pedir la sesión.
 */
export function useUpdateSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: updateMutationKey,
    mutationFn: (session) =>
      apiFetch(`/api/training-sessions/${session.id}`, {
        method: 'PUT',
        body: toRequest(session),
      }),
    onMutate: async (session) => {
      await queryClient.cancelQueries({ queryKey: detailKey(session.id) })
      const previous = queryClient.getQueryData(detailKey(session.id))
      queryClient.setQueryData(detailKey(session.id), {
        ...session,
        totalMinutes: totalMinutes(session.exercises),
      })
      return { previous }
    },
    onError: (_error, session, context) => {
      if (context?.previous)
        queryClient.setQueryData(detailKey(session.id), context.previous)
    },
    onSettled: (_data, _error, session) => {
      // Este cambio todavía cuenta como "en curso": 1 quiere decir que es el último.
      if (queryClient.isMutating({ mutationKey: updateMutationKey }) > 1) return
      queryClient.invalidateQueries({ queryKey: detailKey(session.id) })
      queryClient.invalidateQueries({ queryKey: listKey })
    },
  })
}

/** Elimina una sesión para siempre (los ejercicios quedan en la biblioteca). */
export function useDeleteSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id) =>
      apiFetch(`/api/training-sessions/${id}`, { method: 'DELETE' }),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: detailKey(id) })
      queryClient.invalidateQueries({ queryKey: listKey })
    },
  })
}

/** Suma de las duraciones cargadas (las que no tienen no cuentan), como el backend. */
export function totalMinutes(exercises) {
  return exercises.reduce(
    (sum, exercise) => sum + (exercise.durationMinutes ?? 0),
    0,
  )
}
