import type { Request, Response } from 'express'
import { describe, expect, it, vi } from 'vitest'
import { AppAuthRequiredError } from './errors.js'
import { requireAppAuth } from './requireAppAuth.js'

function buildReq(appUser?: { id: string; username: string }): Request {
  return { session: { appUser } } as unknown as Request
}

describe('requireAppAuth', () => {
  it('calls next() with no arguments when the session has an authenticated app user', () => {
    const next = vi.fn()
    requireAppAuth(buildReq({ id: 'user-1', username: 'admin' }), {} as Response, next)
    expect(next).toHaveBeenCalledWith()
  })

  it('calls next(AppAuthRequiredError) when there is no authenticated app user', () => {
    const next = vi.fn()
    requireAppAuth(buildReq(undefined), {} as Response, next)
    expect(next).toHaveBeenCalledWith(expect.any(AppAuthRequiredError))
  })
})
