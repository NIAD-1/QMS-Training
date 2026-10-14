import assert from 'node:assert/strict'
import { test } from 'node:test'

function formatDuration(minutes) {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rem = minutes % 60
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`
}

function assignmentLabel(status) {
  switch (status) {
    case 'ASSIGNED': return 'Assigned'
    case 'IN_PROGRESS': return 'In Progress'
    case 'COMPLETED': return 'Completed'
    case 'OVERDUE': return 'Overdue'
    case 'EXPIRED': return 'Expired'
    default: return 'Unknown'
  }
}

function assignmentTone(status) {
  switch (status) {
    case 'COMPLETED': return 'success'
    case 'IN_PROGRESS': return 'info'
    case 'OVERDUE':
    case 'EXPIRED': return 'warning'
    case 'ASSIGNED': return 'neutral'
    default: return 'neutral'
  }
}

function safeOptionString(opt) {
  if (typeof opt === 'string') return opt.trim()
  if (typeof opt === 'number') return String(opt)
  if (opt && typeof opt === 'object') {
    return (opt.text || opt.label || opt.option || opt.value || opt.title || JSON.stringify(opt)).trim()
  }
  return String(opt ?? '').trim()
}

function parseJsonArray(raw) {
  if (!raw) return []
  if (Array.isArray(raw)) {
    return raw.map(safeOptionString).filter(Boolean)
  }
  if (typeof raw === 'object') {
    return Object.values(raw).map(safeOptionString).filter(Boolean)
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed.map(safeOptionString).filter(Boolean)
      }
      if (typeof parsed === 'object' && parsed !== null) {
        return Object.values(parsed).map(safeOptionString).filter(Boolean)
      }
      return [raw.trim()]
    } catch {
      return raw.split('\n').map((s) => s.trim()).filter(Boolean)
    }
  }
  return []
}

function buildTestView(raw, attempts) {
  if (!raw) return null
  const userAttempts = attempts.filter((at) => at.assessmentId === raw.id)
  const isPreTest = raw.stage === 'PRE_TEST'
  const isPassed = isPreTest ? userAttempts.length > 0 : userAttempts.some((at) => at.passed)
  const isCompleted = isPreTest
    ? userAttempts.length > 0
    : isPassed || (raw.maxAttempts !== null && userAttempts.length >= raw.maxAttempts)
  const bestScore = userAttempts.length > 0 ? Math.max(...userAttempts.map((at) => at.score)) : null

  return {
    ...raw,
    isPassed,
    isCompleted,
    bestScore,
    attemptCount: userAttempts.length,
  }
}

test('formatDuration - formats minutes to human readable strings', () => {
  assert.equal(formatDuration(15), '15 min')
  assert.equal(formatDuration(59), '59 min')
  assert.equal(formatDuration(60), '1h')
  assert.equal(formatDuration(90), '1h 30m')
  assert.equal(formatDuration(120), '2h')
  assert.equal(formatDuration(135), '2h 15m')
})

test('assignmentLabel and assignmentTone - maps all assignment states correctly', () => {
  assert.equal(assignmentLabel('ASSIGNED'), 'Assigned')
  assert.equal(assignmentTone('ASSIGNED'), 'neutral')

  assert.equal(assignmentLabel('IN_PROGRESS'), 'In Progress')
  assert.equal(assignmentTone('IN_PROGRESS'), 'info')

  assert.equal(assignmentLabel('COMPLETED'), 'Completed')
  assert.equal(assignmentTone('COMPLETED'), 'success')

  assert.equal(assignmentLabel('OVERDUE'), 'Overdue')
  assert.equal(assignmentTone('OVERDUE'), 'warning')

  assert.equal(assignmentLabel('EXPIRED'), 'Expired')
  assert.equal(assignmentTone('EXPIRED'), 'warning')
})

test('parseJsonArray - safely normalizes diverse input structures', () => {
  assert.deepEqual(parseJsonArray(null), [])
  assert.deepEqual(parseJsonArray(['Option A', 'Option B']), ['Option A', 'Option B'])
  assert.deepEqual(parseJsonArray('["Option 1", "Option 2"]'), ['Option 1', 'Option 2'])
  assert.deepEqual(parseJsonArray('Line 1\nLine 2\nLine 3'), ['Line 1', 'Line 2', 'Line 3'])
  assert.deepEqual(parseJsonArray({ a: 'Alpha', b: 'Beta' }), ['Alpha', 'Beta'])
})

test('buildTestView - handles Pre-Test diagnostic scoring correctly', () => {
  const preTest = { id: 'test-pre', stage: 'PRE_TEST', passScore: 70, maxAttempts: 1 }
  
  // Unattempted pre-test
  const unattempted = buildTestView(preTest, [])
  assert.equal(unattempted.isPassed, false)
  assert.equal(unattempted.isCompleted, false)
  assert.equal(unattempted.bestScore, null)
  assert.equal(unattempted.attemptCount, 0)

  // Attempted pre-test with any score counts as passed diagnostic baseline
  const attempted = buildTestView(preTest, [{ assessmentId: 'test-pre', score: 40, passed: false }])
  assert.equal(attempted.isPassed, true)
  assert.equal(attempted.isCompleted, true)
  assert.equal(attempted.bestScore, 40)
  assert.equal(attempted.attemptCount, 1)
})

test('buildTestView - enforces strict pass requirements for Post-Test', () => {
  const postTest = { id: 'test-post', stage: 'POST_TEST', passScore: 75, maxAttempts: 2 }

  // Failed first attempt: not passed, not completed yet because maxAttempts is 2
  const failedOnce = buildTestView(postTest, [
    { assessmentId: 'test-post', score: 60, passed: false },
  ])
  assert.equal(failedOnce.isPassed, false)
  assert.equal(failedOnce.isCompleted, false)
  assert.equal(failedOnce.bestScore, 60)
  assert.equal(failedOnce.attemptCount, 1)

  // Passed second attempt
  const passedSecond = buildTestView(postTest, [
    { assessmentId: 'test-post', score: 60, passed: false },
    { assessmentId: 'test-post', score: 85, passed: true },
  ])
  assert.equal(passedSecond.isPassed, true)
  assert.equal(passedSecond.isCompleted, true)
  assert.equal(passedSecond.bestScore, 85)
  assert.equal(passedSecond.attemptCount, 2)
})

function normalizeQuestionType(raw) {
  if (!raw) return 'MULTIPLE_CHOICE'
  const upper = String(raw).toUpperCase().trim()
  if (upper === 'TRUE_FALSE') return 'TRUE_FALSE'
  if (upper === 'SHORT_ANSWER') return 'SHORT_ANSWER'
  return 'MULTIPLE_CHOICE'
}

test('normalizeQuestionType - coerces and validates QuestionType enum values', () => {
  assert.equal(normalizeQuestionType('multiple_choice'), 'MULTIPLE_CHOICE')
  assert.equal(normalizeQuestionType('MULTIPLE_CHOICE'), 'MULTIPLE_CHOICE')
  assert.equal(normalizeQuestionType('true_false'), 'TRUE_FALSE')
  assert.equal(normalizeQuestionType('TRUE_FALSE'), 'TRUE_FALSE')
  assert.equal(normalizeQuestionType('short_answer'), 'SHORT_ANSWER')
  assert.equal(normalizeQuestionType('SHORT_ANSWER'), 'SHORT_ANSWER')
  assert.equal(normalizeQuestionType(null), 'MULTIPLE_CHOICE')
  assert.equal(normalizeQuestionType(undefined), 'MULTIPLE_CHOICE')
  assert.equal(normalizeQuestionType('unknown_variant'), 'MULTIPLE_CHOICE')
})

