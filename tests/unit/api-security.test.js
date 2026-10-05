import assert from 'node:assert/strict'
import { test } from 'node:test'
import crypto from 'node:crypto'

function timingSafeMatch(provided, expected) {
  if (!provided || !expected) return false
  const providedBuf = Buffer.from(provided)
  const expectedBuf = Buffer.from(expected)
  if (providedBuf.length !== expectedBuf.length) return false
  return crypto.timingSafeEqual(providedBuf, expectedBuf)
}

function sanitizeRedirectUrl(url) {
  if (!url || typeof url !== 'string') return '/dashboard'
  const trimmed = url.trim()
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return trimmed
  }
  return '/dashboard'
}

test('timingSafeMatch - validates secrets securely without timing leakage', () => {
  const secret = 'super-secret-cron-token-12345'
  assert.equal(timingSafeMatch(secret, secret), true)
  assert.equal(timingSafeMatch('wrong-secret-value-abc', secret), false)
  assert.equal(timingSafeMatch('', secret), false)
  assert.equal(timingSafeMatch(secret, ''), false)
  assert.equal(timingSafeMatch('short', secret), false)
})

test('sanitizeRedirectUrl - blocks open redirect attacks', () => {
  assert.equal(sanitizeRedirectUrl('/dashboard'), '/dashboard')
  assert.equal(sanitizeRedirectUrl('/courses/qms-101'), '/courses/qms-101')
  assert.equal(sanitizeRedirectUrl('https://evil.com'), '/dashboard')
  assert.equal(sanitizeRedirectUrl('//evil.com'), '/dashboard')
  assert.equal(sanitizeRedirectUrl('/\\evil.com'), '/dashboard')
  assert.equal(sanitizeRedirectUrl('javascript:alert(1)'), '/dashboard')
})
