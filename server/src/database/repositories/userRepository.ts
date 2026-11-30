import { eq } from 'drizzle-orm'
import { generatePassword, hashPassword, verifyPassword } from '../../auth/password.js'
import { getDb } from '../connection.js'
import { appUsers } from '../schema/users.js'

export type AppUser = typeof appUsers.$inferSelect

export async function findUserByUsername(username: string): Promise<AppUser | undefined> {
  const [row] = await getDb().select().from(appUsers).where(eq(appUsers.username, username)).limit(1)
  return row
}

export async function verifyCredentials(username: string, password: string): Promise<AppUser | undefined> {
  const user = await findUserByUsername(username)
  if (!user) return undefined
  const valid = await verifyPassword(password, user.passwordHash)
  return valid ? user : undefined
}

/**
 * Idempotent: only creates 'admin' if no user with that username exists yet, so a later restart never resets a
 * password that's already been changed. Returns the generated plaintext password only on the call that actually
 * creates the row -- undefined means the admin user already existed (nothing to report).
 */
export async function seedAdminUser(): Promise<string | undefined> {
  const existing = await findUserByUsername('admin')
  if (existing) return undefined

  const password = generatePassword()
  const passwordHash = await hashPassword(password)
  const [inserted] = await getDb()
    .insert(appUsers)
    .values({ username: 'admin', passwordHash })
    .onConflictDoNothing({ target: appUsers.username })
    .returning({ id: appUsers.id })

  // Lost the race against a concurrent seed (another process/replica) -- nothing was actually inserted by us.
  return inserted ? password : undefined
}
