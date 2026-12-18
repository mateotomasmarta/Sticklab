import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'

const statusKey = ['assistant']

/** Si el asistente está disponible y cuántos pedidos quedan hoy: { available, remaining, dailyLimit }. */
export function useAssistantStatus() {
  return useQuery({
    queryKey: statusKey,
    queryFn: ({ signal }) => apiFetch('/api/assistant', { signal }),
  })
}

/**
 * Manda un pedido: { message, sport, exercise: { sheet, animation }, history }.
 * Responde { reply, exercise (o null), remaining }.
 */
export function useAskAssistant() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body) => apiFetch('/api/assistant', { method: 'POST', body }),
    onSuccess: (result) =>
      queryClient.setQueryData(statusKey, (status) =>
        status ? { ...status, remaining: result.remaining } : status,
      ),
    // Con el límite alcanzado, el contador se pone en 0.
    onError: (error) => {
      if (error.status === 429)
        queryClient.setQueryData(statusKey, (status) =>
          status ? { ...status, remaining: 0 } : status,
        )
    },
  })
}
