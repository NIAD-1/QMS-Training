import assert from 'node:assert/strict'
import { test } from 'node:test'
import crypto from 'node:crypto'

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex')
  return { hash, salt }
}

function verifyPassword(password, storedHash, salt) {
  try {
    const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex')
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(storedHash, 'hex'))
  } catch {
    return false
  }
}

function isValidNafdacEmail(email, allowedDomain = 'nafdac.gov.ng') {
  if (!email || !email.includes('@')) return false
  return email.toLowerCase().trim().endsWith(`@${allowedDomain}`)
}

test('hashPassword & verifyPassword - validates correct password with PBKDF2 SHA-512', () => {
  const password = 'SecurePassword!2026'
  const { hash, salt } = hashPassword(password)

  assert.ok(hash.length > 32)
  assert.ok(salt.length === 32)

  const isValid = verifyPassword(password, hash, salt)
  assert.equal(isValid, true)
})

test('verifyPassword - rejects incorrect password', () => {
  const { hash, salt } = hashPassword('CorrectPassword123')
  const isValid = verifyPassword('WrongPassword123', hash, salt)
  assert.equal(isValid, false)
})

test('isValidNafdacEmail - strictly validates official agency domain', () => {
  assert.equal(isValidNafdacEmail('john.doe@nafdac.gov.ng'), true)
  assert.equal(isValidNafdacEmail('director.qms@nafdac.gov.ng'), true)
  assert.equal(isValidNafdacEmail('hacker@external.com'), false)
  assert.equal(isValidNafdacEmail('fake@nafdac.gov.ng.attacker.com'), false)
  assert.equal(isValidNafdacEmail('invalid-email'), false)
})
