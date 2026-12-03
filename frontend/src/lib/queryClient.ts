import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './api'

/** Cliente de TanStack Query compartido por toda la app. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Reintenta solo errores de red o del servidor (5xx); un 4xx no se arregla reintentando.
      retry: (failureCount, error) =>
        failureCount < 2 &&
        (!(error instanceof ApiError) ||
          error.status === 0 ||
          error.status >= 500),
      refetchOnWindowFocus: false,
    },
  },
})
