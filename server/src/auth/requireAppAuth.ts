import type { NextFunction, Request, Response } from 'express'
import { AppAuthRequiredError } from './errors.js'

/** Mounted on everything under /api except /api/health and /api/auth/{login,logout,me} -- see index.ts. */
export function requireAppAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.session.appUser) {
    next(new AppAuthRequiredError())
    return
  }
  next()
}
