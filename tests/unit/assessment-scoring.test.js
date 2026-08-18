import assert from 'node:assert/strict'
import { test } from 'node:test'

function scoreAssessment(questions, userAnswers, passScore) {
  if (!questions || questions.length === 0) return { score: 0, passed: false }
  
  let correctCount = 0
  for (const q of questions) {
    if (userAnswers[q.id] === q.correctAnswer) {
      correctCount++
    }
  }

  const score = Math.round((correctCount / questions.length) * 100)
  const passed = score >= passScore
  return { score, passed }
}

test('scoreAssessment - calculates score and passing threshold correctly', () => {
  const questions = [
    { id: 'q1', correctAnswer: 'A' },
    { id: 'q2', correctAnswer: 'B' },
    { id: 'q3', correctAnswer: 'C' },
    { id: 'q4', correctAnswer: 'D' },
  ]

  const userAnswersPassing = { q1: 'A', q2: 'B', q3: 'C', q4: 'X' }
  const passingResult = scoreAssessment(questions, userAnswersPassing, 70)
  assert.equal(passingResult.score, 75)
  assert.equal(passingResult.passed, true)

  const userAnswersFailing = { q1: 'A', q2: 'X', q3: 'Y', q4: 'Z' }
  const failingResult = scoreAssessment(questions, userAnswersFailing, 70)
  assert.equal(failingResult.score, 25)
  assert.equal(failingResult.passed, false)
})
