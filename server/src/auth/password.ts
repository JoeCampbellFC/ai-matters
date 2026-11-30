import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)
const KEY_LENGTH = 64

/** Stored as `scrypt:<salt-hex>:<hash-hex>` so the KDF is self-describing if it's ever changed later. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const derivedKey = (await scrypt(password, salt, KEY_LENGTH)) as Buffer
  return `scrypt:${salt.toString('hex')}:${derivedKey.toString('hex')}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, hashHex] = stored.split(':')
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false

  const salt = Buffer.from(saltHex, 'hex')
  const expected = Buffer.from(hashHex, 'hex')
  const derivedKey = (await scrypt(password, salt, expected.length)) as Buffer
  return derivedKey.length === expected.length && timingSafeEqual(derivedKey, expected)
}

/** URL-safe, no padding -- cheap to read aloud/copy-paste and never needs encoding in a query string or JSON body. */
export function generatePassword(): string {
  return randomBytes(18).toString('base64url')
}
