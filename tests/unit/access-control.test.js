import assert from 'node:assert/strict'
import { test } from 'node:test'

function hasAccess(userRole, allowedRoles) {
  if (!userRole || !Array.isArray(allowedRoles)) return false
  return allowedRoles.includes(userRole)
}

function canViewCourse({ courseVisibility, isPrivileged, isAssigned }) {
  if (courseVisibility === 'PUBLIC') return true
  if (isPrivileged) return true
  return Boolean(isAssigned)
}

function evaluateRateLimitStatus({ failedAttempts, maxAllowed, windowMinutes = 15 }) {
  if (failedAttempts >= maxAllowed) {
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterMinutes: windowMinutes,
    }
  }
  return {
    allowed: true,
    remainingAttempts: maxAllowed - failedAttempts,
  }
}

test('hasAccess - validates role hierarchy and permissions accurately', () => {
  const adminOnly = ['ADMIN']
  const supervisorOrAdmin = ['ADMIN', 'SUPERVISOR']
  const auditorAudit = ['ADMIN', 'SUPERVISOR', 'AUDITOR']

  assert.equal(hasAccess('ADMIN', adminOnly), true)
  assert.equal(hasAccess('SUPERVISOR', adminOnly), false)
  assert.equal(hasAccess('LEARNER', adminOnly), false)

  assert.equal(hasAccess('SUPERVISOR', supervisorOrAdmin), true)
  assert.equal(hasAccess('ADMIN', supervisorOrAdmin), true)
  assert.equal(hasAccess('LEARNER', supervisorOrAdmin), false)

  assert.equal(hasAccess('AUDITOR', auditorAudit), true)
  assert.equal(hasAccess('LEARNER', auditorAudit), false)
})

test('canViewCourse - protects private courses while allowing public course discovery', () => {
  // Public course can be viewed by anyone
  assert.equal(canViewCourse({ courseVisibility: 'PUBLIC', isPrivileged: false, isAssigned: false }), true)

  // Private course blocked for unassigned general learner
  assert.equal(canViewCourse({ courseVisibility: 'PRIVATE', isPrivileged: false, isAssigned: false }), false)

  // Private course allowed for assigned learner
  assert.equal(canViewCourse({ courseVisibility: 'PRIVATE', isPrivileged: false, isAssigned: true }), true)

  // Private course allowed for privileged auditor/admin/supervisor even if unassigned
  assert.equal(canViewCourse({ courseVisibility: 'PRIVATE', isPrivileged: true, isAssigned: false }), true)
})

test('evaluateRateLimitStatus - enforces email-level and IP-level security thresholds', () => {
  // Fresh account / IP
  const initial = evaluateRateLimitStatus({ failedAttempts: 0, maxAllowed: 5 })
  assert.equal(initial.allowed, true)
  assert.equal(initial.remainingAttempts, 5)

  // 4 failed attempts: 1 remaining
  const warning = evaluateRateLimitStatus({ failedAttempts: 4, maxAllowed: 5 })
  assert.equal(warning.allowed, true)
  assert.equal(warning.remainingAttempts, 1)

  // 5 failed attempts: blocked
  const blocked = evaluateRateLimitStatus({ failedAttempts: 5, maxAllowed: 5 })
  assert.equal(blocked.allowed, false)
  assert.equal(blocked.remainingAttempts, 0)
  assert.equal(blocked.retryAfterMinutes, 15)

  // High threshold IP check (50 for NAT gateways)
  const officeIpCheck = evaluateRateLimitStatus({ failedAttempts: 49, maxAllowed: 50 })
  assert.equal(officeIpCheck.allowed, true)
  assert.equal(officeIpCheck.remainingAttempts, 1)
})
