import { Router } from 'express'
import { z } from 'zod'
import { InvalidCredentialsError } from '../auth/errors.js'
import { verifyCredentials } from '../database/repositories/userRepository.js'

export const appAuthRouter = Router()

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

appAuthRouter.post('/login', async (req, res, next) => {
  try {
    const { username, password } = loginSchema.parse(req.body)
    const user = await verifyCredentials(username, password)
    if (!user) {
      throw new InvalidCredentialsError()
    }

    // Rotate the session id on privilege change (login) to prevent session fixation.
    req.session.regenerate((error) => {
      if (error) {
        next(error)
        return
      }
      req.session.appUser = { id: user.id, username: user.username }
      res.json({ username: user.username })
    })
  } catch (error) {
    next(error)
  }
})

appAuthRouter.post('/logout', (req, res, next) => {
  req.session.destroy((error) => {
    if (error) {
      next(error)
      return
    }
    res.status(204).end()
  })
})

appAuthRouter.get('/me', (req, res) => {
  if (!req.session.appUser) {
    res.status(401).json({ error: { code: 'app_auth_required', message: 'Sign in required.' } })
    return
  }
  res.json({ username: req.session.appUser.username })
})
