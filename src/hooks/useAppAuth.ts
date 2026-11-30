import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/services/api'
import { fetchCurrentUser, login, logout } from '@/services/authService'

export const APP_SESSION_QUERY_KEY = ['auth', 'session'] as const

export function useAppSession() {
  return useQuery({
    queryKey: APP_SESSION_QUERY_KEY,
    queryFn: ({ signal }) => fetchCurrentUser(signal),
    retry: false,
    // A 401 here just means "not logged in yet" -- not worth a refetch-on-focus/reconnect storm.
    refetchOnWindowFocus: false,
    // Let a failed lookup (401) resolve to "no session" instead of surfacing as a query error the UI has to handle.
    throwOnError: false,
  })
}

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ username, password }: { username: string; password: string }) => login(username, password),
    onSuccess: (session) => {
      queryClient.setQueryData(APP_SESSION_QUERY_KEY, session)
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(APP_SESSION_QUERY_KEY, undefined)
      queryClient.clear()
    },
  })
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}
