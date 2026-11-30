import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { verifyCredentialsMock } = vi.hoisted(() => ({
  verifyCredentialsMock: vi.fn(),
}))

vi.mock('../database/repositories/userRepository.js', () => ({
  verifyCredentials: verifyCredentialsMock,
}))

const { appAuthRouter } = await import('./appAuth.js')

function buildApp() {
  const app = express()
  app.use(express.json())
  app.use((req, _res, next) => {
    const session: Record<string, unknown> = {}
    ;(req as unknown as { session: typeof session & { regenerate: (cb: (e?: Error) => void) => void; destroy: (cb: (e?: Error) => void) => void } }).session = Object.assign(session, {
      regenerate(cb: (e?: Error) => void) {
        cb()
      },
      destroy(cb: (e?: Error) => void) {
        cb()
      },
    })
    next()
  })
  app.use('/api/auth', appAuthRouter)
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = error instanceof Error ? error.message : 'error'
    const status = message === 'Incorrect username or password.' ? 401 : 400
    res.status(status).json({ error: { code: 'error', message } })
  })
  return app
}

beforeEach(() => {
  verifyCredentialsMock.mockReset()
})

describe('POST /api/auth/login', () => {
  it('starts a session and returns the username on valid credentials', async () => {
    verifyCredentialsMock.mockResolvedValue({ id: 'user-1', username: 'admin' })
    const res = await request(buildApp()).post('/api/auth/login').send({ username: 'admin', password: 'correct-horse' })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ username: 'admin' })
  })

  it('rejects an unknown username or wrong password', async () => {
    verifyCredentialsMock.mockResolvedValue(undefined)
    const res = await request(buildApp()).post('/api/auth/login').send({ username: 'admin', password: 'wrong' })
    expect(res.status).toBe(401)
  })

  it('rejects a malformed request body', async () => {
    const res = await request(buildApp()).post('/api/auth/login').send({ username: '' })
    expect(res.status).toBe(400)
    expect(verifyCredentialsMock).not.toHaveBeenCalled()
  })
})

describe('POST /api/auth/logout', () => {
  it('destroys the session and returns 204', async () => {
    const res = await request(buildApp()).post('/api/auth/logout')
    expect(res.status).toBe(204)
  })
})

describe('GET /api/auth/me', () => {
  it('returns 401 when there is no authenticated session', async () => {
    const res = await request(buildApp()).get('/api/auth/me')
    expect(res.status).toBe(401)
  })
})
