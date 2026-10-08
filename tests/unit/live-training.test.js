import assert from 'node:assert/strict'
import { test } from 'node:test'

// Helper functions mirroring our live training logic
function generateInviteCode(prefix = 'NAF-LIVE') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return `${prefix}-${code}`
}

function getSafeEmbedUrl(url) {
  if (!url) return null
  const trimmed = url.trim()

  const ytMatch = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  if (ytMatch && ytMatch[1]) {
    return `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=1&modestbranding=1&rel=0`
  }

  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?([0-9]+)/)
  if (vimeoMatch && vimeoMatch[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`
  }

  return trimmed
}

function verifyAttendanceCode(session, submittedCode, userInvitationCode) {
  if (!submittedCode) return false
  const clean = submittedCode.trim().toUpperCase()
  if (session.attendanceCode && clean === session.attendanceCode.toUpperCase()) return true
  if (session.inviteCode && clean === session.inviteCode.toUpperCase()) return true
  if (userInvitationCode && clean === userInvitationCode.toUpperCase()) return true
  return false
}

function checkCapacity(maxParticipants, currentRegistrations) {
  if (!maxParticipants || maxParticipants <= 0) return { canRegister: true }
  return {
    canRegister: currentRegistrations < maxParticipants,
    availableSeats: Math.max(0, maxParticipants - currentRegistrations),
  }
}

test('generateInviteCode - produces formatted alphanumeric code', () => {
  const code = generateInviteCode('NAF-PRIV')
  assert.match(code, /^NAF-PRIV-[A-Z0-9]{6}$/)
})

test('getSafeEmbedUrl - transforms YouTube watch and short URLs into embed URLs', () => {
  const standardYt = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
  assert.equal(getSafeEmbedUrl(standardYt), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&modestbranding=1&rel=0')

  const shortYt = 'https://youtu.be/dQw4w9WgXcQ'
  assert.equal(getSafeEmbedUrl(shortYt), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&modestbranding=1&rel=0')

  const vimeo = 'https://vimeo.com/123456789'
  assert.equal(getSafeEmbedUrl(vimeo), 'https://player.vimeo.com/video/123456789?autoplay=1')

  const jitsi = 'https://meet.jit.si/NAFDAC-QMS-Room-01'
  assert.equal(getSafeEmbedUrl(jitsi), 'https://meet.jit.si/NAFDAC-QMS-Room-01')

  assert.equal(getSafeEmbedUrl(null), null)
})

test('verifyAttendanceCode - accepts attendance code, session invite code, and user invitation code', () => {
  const publicSession = { attendanceCode: 'QMS-2026', inviteCode: null }
  assert.equal(verifyAttendanceCode(publicSession, 'QMS-2026', null), true)
  assert.equal(verifyAttendanceCode(publicSession, 'qms-2026', null), true) // case-insensitive
  assert.equal(verifyAttendanceCode(publicSession, 'WRONG-CODE', null), false)

  const privateSession = { attendanceCode: null, inviteCode: 'NAF-PRIV-8X2F1A' }
  assert.equal(verifyAttendanceCode(privateSession, 'NAF-PRIV-8X2F1A', null), true)
  assert.equal(verifyAttendanceCode(privateSession, 'naf-priv-8x2f1a', null), true)
  assert.equal(verifyAttendanceCode(privateSession, 'WRONG', null), false)

  // Specific user invitation code
  assert.equal(verifyAttendanceCode(privateSession, 'USER-SPECIFIC-CODE', 'USER-SPECIFIC-CODE'), true)
})

test('checkCapacity - enforces maximum participant seat limit', () => {
  const unlimited = checkCapacity(null, 500)
  assert.equal(unlimited.canRegister, true)

  const openRoom = checkCapacity(100, 95)
  assert.equal(openRoom.canRegister, true)
  assert.equal(openRoom.availableSeats, 5)

  const fullRoom = checkCapacity(100, 100)
  assert.equal(fullRoom.canRegister, false)
  assert.equal(fullRoom.availableSeats, 0)
})

// ── 4-Stage Live Training Pipeline Logic ──
function evaluateLivePipelineStage({ hasPreTest, preTestCompleted, hasPostTest, postTestCompleted, attendanceVerified }) {
  const canAccessLiveClassroom = !hasPreTest || preTestCompleted
  const canAccessPostTest = canAccessLiveClassroom
  const canAccessAttendance = (!hasPostTest || postTestCompleted) && canAccessLiveClassroom

  let currentStage = 'LIVE_CLASSROOM'
  if (hasPreTest && !preTestCompleted) {
    currentStage = 'PRE_TEST'
  } else if (attendanceVerified) {
    currentStage = 'ATTENDANCE'
  } else if (hasPostTest && postTestCompleted) {
    currentStage = 'ATTENDANCE'
  }

  return {
    canAccessLiveClassroom,
    canAccessPostTest,
    canAccessAttendance,
    currentStage,
  }
}

function calculateTimerState(startTimeMs, timeLimitSeconds = 300, nowMs = Date.now()) {
  const elapsed = Math.floor((nowMs - startTimeMs) / 1000)
  const remaining = Math.max(0, timeLimitSeconds - elapsed)
  const minutes = Math.floor(remaining / 60)
  const seconds = remaining % 60
  const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  const shouldAutoSubmit = remaining === 0

  return { remaining, formatted, shouldAutoSubmit }
}

test('evaluateLivePipelineStage - gates Live Classroom until Pre-Test is complete', () => {
  // Course with Pre-Test, trainee has not taken it yet
  const stage1 = evaluateLivePipelineStage({
    hasPreTest: true,
    preTestCompleted: false,
    hasPostTest: true,
    postTestCompleted: false,
    attendanceVerified: false,
  })
  assert.equal(stage1.currentStage, 'PRE_TEST')
  assert.equal(stage1.canAccessLiveClassroom, false)
  assert.equal(stage1.canAccessPostTest, false)
  assert.equal(stage1.canAccessAttendance, false)

  // Trainee completes Pre-Test -> unlocks Live Classroom
  const stage2 = evaluateLivePipelineStage({
    hasPreTest: true,
    preTestCompleted: true,
    hasPostTest: true,
    postTestCompleted: false,
    attendanceVerified: false,
  })
  assert.equal(stage2.currentStage, 'LIVE_CLASSROOM')
  assert.equal(stage2.canAccessLiveClassroom, true)
  assert.equal(stage2.canAccessPostTest, true)
  assert.equal(stage2.canAccessAttendance, false) // Still cannot access attendance until Post-Test is done
})

test('evaluateLivePipelineStage - gates Attendance PIN until Post-Test is complete', () => {
  // Trainee in Live Classroom wants to skip to attendance without post-test
  const beforePostTest = evaluateLivePipelineStage({
    hasPreTest: true,
    preTestCompleted: true,
    hasPostTest: true,
    postTestCompleted: false,
    attendanceVerified: false,
  })
  assert.equal(beforePostTest.canAccessAttendance, false)

  // Trainee finishes Post-Test -> unlocks Stage 4 (Attendance PIN)
  const afterPostTest = evaluateLivePipelineStage({
    hasPreTest: true,
    preTestCompleted: true,
    hasPostTest: true,
    postTestCompleted: true,
    attendanceVerified: false,
  })
  assert.equal(afterPostTest.currentStage, 'ATTENDANCE')
  assert.equal(afterPostTest.canAccessAttendance, true)

  // Trainee verifies attendance PIN -> completes live training
  const verified = evaluateLivePipelineStage({
    hasPreTest: true,
    preTestCompleted: true,
    hasPostTest: true,
    postTestCompleted: true,
    attendanceVerified: true,
  })
  assert.equal(verified.currentStage, 'ATTENDANCE')
  assert.equal(verified.canAccessAttendance, true)
})

test('calculateTimerState - strictly enforces 5-minute countdown and auto-submit at 00:00', () => {
  const start = 1000000

  // At start: 300 seconds (05:00)
  const t0 = calculateTimerState(start, 300, start)
  assert.equal(t0.remaining, 300)
  assert.equal(t0.formatted, '05:00')
  assert.equal(t0.shouldAutoSubmit, false)

  // At 2 minutes elapsed (120s): 180 seconds left (03:00)
  const t120 = calculateTimerState(start, 300, start + 120 * 1000)
  assert.equal(t120.remaining, 180)
  assert.equal(t120.formatted, '03:00')
  assert.equal(t120.shouldAutoSubmit, false)

  // At 4 minutes 30s elapsed (270s): 30 seconds left (00:30)
  const t270 = calculateTimerState(start, 300, start + 270 * 1000)
  assert.equal(t270.remaining, 30)
  assert.equal(t270.formatted, '00:30')
  assert.equal(t270.shouldAutoSubmit, false)

  // At 5 minutes elapsed (300s): 0 seconds left (00:00) -> auto-submit triggers!
  const t300 = calculateTimerState(start, 300, start + 300 * 1000)
  assert.equal(t300.remaining, 0)
  assert.equal(t300.formatted, '00:00')
  assert.equal(t300.shouldAutoSubmit, true)

  // Past 5 minutes: clamps to 0 (00:00) -> auto-submit triggers
  const t400 = calculateTimerState(start, 300, start + 400 * 1000)
  assert.equal(t400.remaining, 0)
  assert.equal(t400.formatted, '00:00')
  assert.equal(t400.shouldAutoSubmit, true)
})

