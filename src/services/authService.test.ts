import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './api'
import { fetchCurrentUser, login, logout } from './authService'

function mockFetchOnce(response: { status: number; body?: unknown }) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      status: response.status,
      ok: response.status >= 200 && response.status < 300,
      json: async () => response.body,
    }),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchCurrentUser', () => {
  it('returns the session when authenticated', async () => {
    mockFetchOnce({ status: 200, body: { username: 'admin' } })
    await expect(fetchCurrentUser()).resolves.toEqual({ username: 'admin' })
  })

  it('throws an ApiError when there is no session', async () => {
    mockFetchOnce({ status: 401, body: { error: { code: 'app_auth_required', message: 'Sign in required.' } } })
    await expect(fetchCurrentUser()).rejects.toBeInstanceOf(ApiError)
  })
})

describe('login', () => {
  it('returns the session on success', async () => {
    mockFetchOnce({ status: 200, body: { username: 'admin' } })
    await expect(login('admin', 'correct-password')).resolves.toEqual({ username: 'admin' })
  })

  it('throws an ApiError on invalid credentials', async () => {
    mockFetchOnce({ status: 401, body: { error: { code: 'invalid_credentials', message: 'Incorrect username or password.' } } })
    await expect(login('admin', 'wrong')).rejects.toBeInstanceOf(ApiError)
  })
})

describe('logout', () => {
  it('resolves without a body on 204', async () => {
    mockFetchOnce({ status: 204 })
    await expect(logout()).resolves.toBeUndefined()
  })
})
