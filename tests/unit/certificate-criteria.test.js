import assert from 'node:assert/strict'
import { test } from 'node:test'

function evaluateCourseCompletion({
  totalLessons,
  completedLessonCount,
  hasPostTest,
  postTestPassed,
  moduleQuizzesTotal = 0,
  moduleQuizzesPassedCount = 0,
}) {
  if (totalLessons === 0) {
    return { isComplete: false, reason: 'Course has no lessons configured' }
  }

  const allLessonsCompleted = completedLessonCount >= totalLessons

  if (hasPostTest) {
    if (!postTestPassed) {
      return { isComplete: false, reason: 'Final post-test has not been passed' }
    }
    if (!allLessonsCompleted) {
      return {
        isComplete: false,
        reason: `Not all lessons completed (${completedLessonCount}/${totalLessons})`,
      }
    }
    if (moduleQuizzesTotal > 0 && moduleQuizzesPassedCount < moduleQuizzesTotal) {
      return {
        isComplete: false,
        reason: `Not all module quizzes passed (${moduleQuizzesPassedCount}/${moduleQuizzesTotal})`,
      }
    }
    return { isComplete: true }
  }

  if (!allLessonsCompleted) {
    return {
      isComplete: false,
      reason: `Not all lessons completed (${completedLessonCount}/${totalLessons})`,
    }
  }

  if (moduleQuizzesTotal > 0 && moduleQuizzesPassedCount < moduleQuizzesTotal) {
    return {
      isComplete: false,
      reason: `Not all module quizzes passed (${moduleQuizzesPassedCount}/${moduleQuizzesTotal})`,
    }
  }

  return { isComplete: true }
}

test('evaluateCourseCompletion - rejects incomplete course with zero lessons', () => {
  const result = evaluateCourseCompletion({
    totalLessons: 0,
    completedLessonCount: 0,
    hasPostTest: false,
    postTestPassed: false,
  })
  assert.equal(result.isComplete, false)
  assert.match(result.reason, /no lessons configured/)
})

test('evaluateCourseCompletion - blocks completion if trainee is in module 2 and post-test is pending', () => {
  const result = evaluateCourseCompletion({
    totalLessons: 6,
    completedLessonCount: 3, // Only finished module 1, currently in module 2
    hasPostTest: true,
    postTestPassed: false,
  })
  assert.equal(result.isComplete, false)
  assert.equal(result.reason, 'Final post-test has not been passed')
})

test('evaluateCourseCompletion - blocks completion if post-test passed but lessons are skipped', () => {
  const result = evaluateCourseCompletion({
    totalLessons: 10,
    completedLessonCount: 7,
    hasPostTest: true,
    postTestPassed: true,
  })
  assert.equal(result.isComplete, false)
  assert.match(result.reason, /Not all lessons completed \(7\/10\)/)
})

test('evaluateCourseCompletion - awards certificate only when all lessons done and post-test passed', () => {
  const result = evaluateCourseCompletion({
    totalLessons: 10,
    completedLessonCount: 10,
    hasPostTest: true,
    postTestPassed: true,
    moduleQuizzesTotal: 2,
    moduleQuizzesPassedCount: 2,
  })
  assert.equal(result.isComplete, true)
})
