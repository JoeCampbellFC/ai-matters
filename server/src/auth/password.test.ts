import { describe, expect, it } from 'vitest'
import { generatePassword, hashPassword, verifyPassword } from './password.js'

describe('hashPassword / verifyPassword', () => {
  it('verifies the correct password against its own hash', async () => {
    const hash = await hashPassword('correct-horse-battery-staple')
    await expect(verifyPassword('correct-horse-battery-staple', hash)).resolves.toBe(true)
  })

  it('rejects an incorrect password', async () => {
    const hash = await hashPassword('correct-horse-battery-staple')
    await expect(verifyPassword('wrong-password', hash)).resolves.toBe(false)
  })

  it('produces a different hash each time (random salt)', async () => {
    const [a, b] = await Promise.all([hashPassword('same-password'), hashPassword('same-password')])
    expect(a).not.toBe(b)
  })

  it('rejects malformed stored hashes instead of throwing', async () => {
    await expect(verifyPassword('anything', 'not-a-real-hash')).resolves.toBe(false)
  })
})

describe('generatePassword', () => {
  it('generates a non-empty, URL-safe string', () => {
    const password = generatePassword()
    expect(password.length).toBeGreaterThan(16)
    expect(password).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('generates a different value each call', () => {
    expect(generatePassword()).not.toBe(generatePassword())
  })
})
