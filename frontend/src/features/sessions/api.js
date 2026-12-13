import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'

export const sessionsQueryKey = ['training-sessions']
const listKey = [...sessionsQueryKey, 'list']
export const sessionDetailKey = (id) => [...sessionsQueryKey, 'detail', id]
const detailKey = sessionDetailKey
const updateMutationKey = [...sessionsQueryKey, 'update']

/**
 * Listado resumido de sesiones (cantidad de ejercicios y minutos totales), por fecha.
 * `filters`: { q, sport, category } (vacíos: todas).
 */
export function useSessions(filters = {}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value)
  }
  const query = params.toString()

  return useQuery({
    queryKey: [...listKey, query],
    queryFn: ({ signal }) =>
      apiFetch(`/api/training-sessions${query ? `?${query}` : ''}`, {
        signal,
      }),
    placeholderData: keepPreviousData,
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

/**
 * Cuerpo del PUT/POST a partir de una sesión completa (la de la API o una modificada).
 * `items`: ejercicios ({ type: 'EXERCISE', exercise, note }) y textos ({ type: 'TEXT', text }) en orden.
 */
export function toRequest(session) {
  return {
    title: session.title,
    date: session.date || null,
    sport: session.sport || null,
    category: session.category || null,
    items: session.items.map((item) =>
      item.type === 'TEXT'
        ? { text: item.text }
        : { exerciseId: item.exercise.id, note: item.note || null },
    ),
  }
}

/** Ejercicio como ítem de la sesión (sin nota). */
export function exerciseItem(exercise) {
  return { type: 'EXERCISE', exercise, text: null, note: null }
}

/** Bloque de texto de la sesión. */
export function textItem(text) {
  return { type: 'TEXT', exercise: null, text, note: null }
}

/** Copia de la sesión ("Título (copia)") con sus ejercicios, notas y textos. Devuelve la copia. */
export function useDuplicateSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id) =>
      apiFetch(`/api/training-sessions/${id}/duplicate`, { method: 'POST' }),
    onSuccess: (session) => {
      queryClient.setQueryData(detailKey(session.id), session)
      queryClient.invalidateQueries({ queryKey: listKey })
    },
  })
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
 * Con varios cambios seguidos se mandan en orden, uno por vez, y recién al terminar el último se vuelve a pedir
 * la sesión.
 */
export function useUpdateSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: updateMutationKey,
    // De a uno y en orden: cada PUT reemplaza la lista entera y dos a la vez chocan en el servidor.
    scope: { id: 'training-session-update' },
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
        totalMinutes: totalMinutes(session.items),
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

/** Suma de las duraciones cargadas de los ejercicios (las que no tienen no cuentan), como el backend. */
export function totalMinutes(items) {
  return items.reduce(
    (sum, item) => sum + (item.exercise?.durationMinutes ?? 0),
    0,
  )
}
