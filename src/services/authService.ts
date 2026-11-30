import { apiRequest } from './api'

export interface AppSession {
  username: string
}

export async function fetchCurrentUser(signal?: AbortSignal): Promise<AppSession> {
  return apiRequest<AppSession>('/auth/me', { signal })
}

export async function login(username: string, password: string): Promise<AppSession> {
  return apiRequest<AppSession>('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
}

export async function logout(): Promise<void> {
  await apiRequest<void>('/auth/logout', { method: 'POST' })
}
