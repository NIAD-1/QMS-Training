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

/**
 * Saves a user's password credential in the database.
 */
export async function saveUserPasswordCredential(userId: string, email: string, password: string): Promise<void> {
  const normalizedEmail = email.toLowerCase().trim()
  const { hash, salt } = hashPassword(password)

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
  } catch (err) {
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
        await migrateLegacyCredential(record.userId, normalizedEmail, parts[1], parts[2])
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
        await migrateLegacyCredential(user.id, normalizedEmail, parts[1], parts[2])
        return { salt: parts[1], hash: parts[2] }
      }
    }
  } catch (err) {
    console.warn('[getUserPasswordCredential] User check warning:', err)
  }

  return null
}
