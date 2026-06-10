# API Specification

## Principles
- keep the API aligned to the modular monolith architecture
- expose role-aware endpoints
- preserve auditability for write operations
- treat Stream as an external content source, not managed media

## Auth
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/session`

## Users
- `GET /api/users/me`
- `GET /api/users/:userId`
- `GET /api/users/:userId/certificates`
- `GET /api/users/:userId/progress`

## Notifications
- `GET /api/notifications`
- `POST /api/notifications/:notificationId/read`
- `POST /api/notifications/read-all`

## Courses
- `GET /api/courses`
- `GET /api/courses/:courseId`
- `POST /api/courses`
- `PATCH /api/courses/:courseId`
- `POST /api/courses/:courseId/publish`
- `POST /api/courses/:courseId/archive`

## Modules And Lessons
- `POST /api/courses/:courseId/modules`
- `PATCH /api/modules/:moduleId`
- `POST /api/modules/:moduleId/lessons`
- `PATCH /api/lessons/:lessonId`
- `POST /api/lessons/:lessonId/complete`

## Assignments
- `POST /api/assignments`
- `GET /api/assignments`
- `PATCH /api/assignments/:assignmentId`
- `GET /api/users/:userId/assignments`

## Live Training Sessions
- `GET /api/courses/:courseId/training-sessions`
- `POST /api/courses/:courseId/training-sessions`
- `PATCH /api/training-sessions/:sessionId`
- `POST /api/training-sessions/:sessionId/register`
- `POST /api/training-sessions/:sessionId/attendance`
- `POST /api/training-sessions/:sessionId/evaluations`
- `POST /api/jobs/email-broadcasts`
- `POST /api/jobs/expire-assignments`

## Assessments
- `GET /api/courses/:courseId/assessment`
- `POST /api/assessments/:assessmentId/questions`
- `POST /api/assessments/:assessmentId/attempts`
- `GET /api/assessment-attempts/:attemptId`

## Certificates
- `POST /api/courses/:courseId/certificates/issue`
- `GET /api/certificates/:certificateNumber/verify`
- `POST /api/certificates/:certificateId/revoke`

## Reports
- `GET /api/reports/completion`
- `GET /api/reports/overdue`
- `GET /api/reports/team-completion`

## Audit
- `GET /api/audit/logs`
- `GET /api/audit/evidence/users/:userId`
- `GET /api/audit/evidence/courses/:courseId`

## Access Expectations
- learners can access their own assignments, progress, attempts, and certificates
- supervisors can access team reporting endpoints only
- admins can create and mutate learning content and assignments
- auditors can access audit and evidence endpoints without content authoring rights
