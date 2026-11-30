import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

/** App-level login (gates the whole app from anonymous internet access) -- distinct from the per-browser-session iManage OAuth tokens in auth/session.ts. */
export const appUsers = pgTable('app_users', {
  id: uuid('id').primaryKey().defaultRandom(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})
