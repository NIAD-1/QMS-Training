import crypto from 'crypto'
import { prisma } from '@/lib/prisma'

const PASSWORD_ITERATIONS = 100000
const PASSWORD_ALGORITHM = 'pbkdf2-sha512'

/**
 * Hashes a plaintext password using PBKDF2 with SHA-512 and a secure random salt.
 */
export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.pbkdf2Sync(password, salt, PASSWORD_ITERATIONS, 64, 'sha512').toString('hex')
  return { hash, salt }
}

/**
 * Verifies a plaintext password against a stored PBKDF2 hash using timing-safe comparison.
 */
export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  try {
    const hash = crypto.pbkdf2Sync(password, salt, PASSWORD_ITERATIONS, 64, 'sha512').toString('hex')
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(storedHash, 'hex'))
  } catch {
    return false
  }
}

let isTableEnsured = false

/**
 * Ensures the password_credentials table and indexes exist in the PostgreSQL database.
 * This runs idempotently using CREATE TABLE IF NOT EXISTS and CREATE UNIQUE INDEX IF NOT EXISTS.
 */
export async function ensurePasswordCredentialsTable(): Promise<boolean> {
  if (isTableEnsured) return true
  try {
    const ddlStatements = [
      `CREATE TABLE IF NOT EXISTS "password_credentials" (
        "id" UUID NOT NULL DEFAULT gen_random_uuid(),
        "userId" UUID NOT NULL,
        "email" TEXT NOT NULL,
        "passwordHash" TEXT NOT NULL,
        "salt" TEXT NOT NULL,
        "algorithm" TEXT NOT NULL DEFAULT 'pbkdf2-sha512',
        "iterations" INTEGER NOT NULL DEFAULT 100000,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "lastChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "password_credentials_pkey" PRIMARY KEY ("id"),
        CONSTRAINT "password_credentials_userId_fkey"
          FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "password_credentials_userId_key" ON "password_credentials"("userId")`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "password_credentials_email_key" ON "password_credentials"("email")`,
      `CREATE INDEX IF NOT EXISTS "password_credentials_email_idx" ON "password_credentials"("email")`,
    ]

    for (const statement of ddlStatements) {
      await prisma.$executeRawUnsafe(statement)
    }

    isTableEnsured = true
    console.info('[ensurePasswordCredentialsTable] Verified/created password_credentials table successfully.')
    return true
  } catch (err) {
    console.warn('[ensurePasswordCredentialsTable] Auto-creation failed or lacked DDL permissions:', err)
    return false
  }
}

/**
 * Saves a user's password credential in the database.
 * Resiliently handles missing table with self-healing creation and legacy token fallback.
 */
export async function saveUserPasswordCredential(userId: string, email: string, password: string): Promise<void> {
  const normalizedEmail = email.toLowerCase().trim()
  const { hash, salt } = hashPassword(password)

  let savedInPrimaryTable = false

  try {
    await prisma.passwordCredential.upsert({
      where: { userId },
      create: {
        userId,
        email: normalizedEmail,
        passwordHash: hash,
        salt,
        algorithm: PASSWORD_ALGORITHM,
        iterations: PASSWORD_ITERATIONS,
        lastChangedAt: new Date(),
      },
      update: {
        email: normalizedEmail,
        passwordHash: hash,
        salt,
        algorithm: PASSWORD_ALGORITHM,
        iterations: PASSWORD_ITERATIONS,
        lastChangedAt: new Date(),
      },
    })
    savedInPrimaryTable = true
  } catch (err: any) {
    const isMissingTable =
      err?.code === 'P2021' ||
      String(err?.message || '').toLowerCase().includes('password_credentials') ||
      String(err?.message || '').toLowerCase().includes('does not exist')

    if (isMissingTable) {
      console.warn('[saveUserPasswordCredential] Table password_credentials missing, auto-creating table...')
      const created = await ensurePasswordCredentialsTable()
      if (created) {
        try {
          await prisma.passwordCredential.upsert({
            where: { userId },
            create: {
              userId,
              email: normalizedEmail,
              passwordHash: hash,
              salt,
              algorithm: PASSWORD_ALGORITHM,
              iterations: PASSWORD_ITERATIONS,
              lastChangedAt: new Date(),
            },
            update: {
              email: normalizedEmail,
              passwordHash: hash,
              salt,
              algorithm: PASSWORD_ALGORITHM,
              iterations: PASSWORD_ITERATIONS,
              lastChangedAt: new Date(),
            },
          })
          savedInPrimaryTable = true
        } catch (retryErr) {
          console.error('[saveUserPasswordCredential] Retry upsert after table creation failed:', retryErr)
        }
      }
    } else {
      console.error('[saveUserPasswordCredential] Unexpected error saving password credential:', err)
    }
  }

  // Resilient fallback: If the password_credentials table could not be used,
  // save the credential in magic_tokens as a fallback so the officer's activation succeeds.
  if (!savedInPrimaryTable) {
    console.warn('[saveUserPasswordCredential] Falling back to resilient MagicToken credential storage.')
    try {
      const tokenPayload = `pwd:${salt}:${hash}`
      await prisma.magicToken.create({
        data: {
          userId,
          email: normalizedEmail,
          token: tokenPayload,
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
        },
      })
    } catch (fallbackErr) {
      console.error('[saveUserPasswordCredential] Fallback token storage also failed:', fallbackErr)
      throw new Error('Failed to securely store account credentials. Please retry or contact system administrator.')
    }
  } else {
    // Only clean up legacy tokens once savedInPrimaryTable is true
    await Promise.allSettled([
      prisma.magicToken.deleteMany({
        where: { email: normalizedEmail, token: { startsWith: 'pwd:' } },
      }),
      prisma.user.updateMany({
        where: {
          id: userId,
          employeeId: { startsWith: 'pwd:' },
        },
        data: { employeeId: null },
      }),
    ])
  }
}

async function migrateLegacyCredential(
  userId: string,
  email: string,
  salt: string,
  hash: string,
): Promise<void> {
  const normalizedEmail = email.toLowerCase().trim()

  try {
    await prisma.passwordCredential.upsert({
      where: { userId },
      create: {
        userId,
        email: normalizedEmail,
        passwordHash: hash,
        salt,
        algorithm: PASSWORD_ALGORITHM,
        iterations: PASSWORD_ITERATIONS,
      },
      update: {
        email: normalizedEmail,
        passwordHash: hash,
        salt,
        algorithm: PASSWORD_ALGORITHM,
        iterations: PASSWORD_ITERATIONS,
      },
    })
  } catch (err) {
    console.warn('[migrateLegacyCredential] Password credential migration warning:', err)
  }
}

/**
 * Retrieves the stored password salt and hash for a user.
 */
export async function getUserPasswordCredential(email: string): Promise<{ salt: string; hash: string } | null> {
  const normalizedEmail = email.toLowerCase().trim()

  try {
    const credential = await prisma.passwordCredential.findUnique({
      where: { email: normalizedEmail },
    })

    if (credential) {
      return { salt: credential.salt, hash: credential.passwordHash }
    }
  } catch (err: any) {
    const isMissingTable =
      err?.code === 'P2021' ||
      String(err?.message || '').toLowerCase().includes('password_credentials') ||
      String(err?.message || '').toLowerCase().includes('does not exist')

    if (isMissingTable) {
      ensurePasswordCredentialsTable().catch(() => null)
    }
    console.warn('[getUserPasswordCredential] PasswordCredential check warning:', err)
  }

  // Legacy compatibility: read old pwd records and promote them to password_credentials.
  try {
    const record = await prisma.magicToken.findFirst({
      where: {
        email: normalizedEmail,
        token: { startsWith: 'pwd:' },
      },
      orderBy: { createdAt: 'desc' },
    })

    if (record?.token) {
      const parts = record.token.split(':')
      if (record.userId && parts.length === 3 && parts[0] === 'pwd' && parts[1] && parts[2]) {
        migrateLegacyCredential(record.userId, normalizedEmail, parts[1], parts[2]).catch(() => null)
        return { salt: parts[1], hash: parts[2] }
      }
    }
  } catch (err) {
    console.warn('[getUserPasswordCredential] MagicToken check warning:', err)
  }

  // Legacy compatibility: read old employeeId fallback and promote it.
  try {
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, employeeId: true },
    })

    if (user?.employeeId?.startsWith('pwd:')) {
      const parts = user.employeeId.split(':')
      if (parts.length === 3 && parts[0] === 'pwd' && parts[1] && parts[2]) {
        migrateLegacyCredential(user.id, normalizedEmail, parts[1], parts[2]).catch(() => null)
        return { salt: parts[1], hash: parts[2] }
      }
    }
  } catch (err) {
    console.warn('[getUserPasswordCredential] User check warning:', err)
  }

  return null
}
