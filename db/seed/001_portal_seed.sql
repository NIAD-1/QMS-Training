BEGIN;

INSERT INTO "users" ("id", "employeeId", "name", "email", "role", "department", "managerId", "status", "createdAt", "updatedAt")
VALUES
  ('11111111-1111-4111-8111-111111111111', 'NAF-001', 'Ada Nnaji', 'ada.nnaji@nafdac.local', 'LEARNER', 'Regulatory Operations', '22222222-2222-4222-8222-222222222222', 'ACTIVE', TIMESTAMP '2026-04-10 09:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('22222222-2222-4222-8222-222222222222', 'NAF-002', 'Bala Yusuf', 'bala.yusuf@nafdac.local', 'SUPERVISOR', 'Quality Operations', '33333333-3333-4333-8333-333333333333', 'ACTIVE', TIMESTAMP '2026-04-10 09:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('33333333-3333-4333-8333-333333333333', 'NAF-003', 'Chika Okonkwo', 'chika.okonkwo@nafdac.local', 'ADMIN', 'Training and Compliance', NULL, 'ACTIVE', TIMESTAMP '2026-04-10 09:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('44444444-4444-4444-8444-444444444444', 'NAF-004', 'Dami Afolayan', 'dami.afolayan@nafdac.local', 'AUDITOR', 'Quality Assurance', NULL, 'ACTIVE', TIMESTAMP '2026-04-10 09:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('55555555-5555-4555-8555-555555555555', 'NAF-005', 'Ngozi Eze', 'ngozi.eze@nafdac.local', 'LEARNER', 'Quality Control', '22222222-2222-4222-8222-222222222222', 'ACTIVE', TIMESTAMP '2026-04-11 10:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('66666666-6666-4666-8666-666666666666', 'NAF-006', 'Tunde Ajayi', 'tunde.ajayi@nafdac.local', 'LEARNER', 'Laboratory QA', '22222222-2222-4222-8222-222222222222', 'ACTIVE', TIMESTAMP '2026-04-11 10:00:00', TIMESTAMP '2026-04-24 12:00:00')
ON CONFLICT ("id") DO UPDATE SET
  "employeeId" = EXCLUDED."employeeId",
  "name" = EXCLUDED."name",
  "email" = EXCLUDED."email",
  "role" = EXCLUDED."role",
  "department" = EXCLUDED."department",
  "managerId" = EXCLUDED."managerId",
  "status" = EXCLUDED."status",
  "updatedAt" = EXCLUDED."updatedAt";

INSERT INTO "courses" ("id", "code", "title", "description", "category", "status", "createdById", "publishedAt", "archivedAt", "createdAt", "updatedAt")
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'QMS-101', 'Quality Fundamentals', 'Baseline QMS orientation for internal staff and regulated operations.', 'Core QMS', 'PUBLISHED', '33333333-3333-4333-8333-333333333333', TIMESTAMP '2026-04-12 10:00:00', NULL, TIMESTAMP '2026-04-10 09:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', 'DOC-204', 'Controlled Document Practice', 'Document control discipline with review evidence and policy checkpoints.', 'Document Control', 'DRAFT', '33333333-3333-4333-8333-333333333333', NULL, NULL, TIMESTAMP '2026-04-10 09:30:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc3', 'AUD-310', 'Audit Readiness Refresh', 'Refresher training for audit evidence preparation and retraining readiness.', 'Audit Readiness', 'PUBLISHED', '33333333-3333-4333-8333-333333333333', TIMESTAMP '2026-04-15 11:00:00', NULL, TIMESTAMP '2026-04-11 10:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd4', 'SUP-115', 'Supervisor Compliance Oversight', 'Role-specific learning path for monitoring completion and coaching overdue staff.', 'Leadership', 'PUBLISHED', '33333333-3333-4333-8333-333333333333', TIMESTAMP '2026-04-14 12:00:00', NULL, TIMESTAMP '2026-04-11 10:30:00', TIMESTAMP '2026-04-24 12:00:00')
ON CONFLICT ("id") DO UPDATE SET
  "code" = EXCLUDED."code",
  "title" = EXCLUDED."title",
  "description" = EXCLUDED."description",
  "category" = EXCLUDED."category",
  "status" = EXCLUDED."status",
  "createdById" = EXCLUDED."createdById",
  "publishedAt" = EXCLUDED."publishedAt",
  "updatedAt" = EXCLUDED."updatedAt";

INSERT INTO "course_modules" ("id", "courseId", "title", "description", "sortOrder", "createdAt", "updatedAt")
VALUES
  ('aaaa1111-aaaa-4aaa-8aaa-aaaaaaaa1111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'QMS Foundations', 'Key principles and terminology.', 1, TIMESTAMP '2026-04-12 10:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('bbbb2222-bbbb-4bbb-8bbb-bbbbbbbb2222', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', 'Document Lifecycle', 'How controlled documents move through the system.', 1, TIMESTAMP '2026-04-12 11:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('cccc3333-cccc-4ccc-8ccc-cccccccc3333', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3', 'Audit Refresh', 'What teams must provide during review.', 1, TIMESTAMP '2026-04-15 11:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('dddd4444-dddd-4ddd-8ddd-dddddddd4444', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd4', 'Supervisor Signals', 'How to read team completion and retraining posture.', 1, TIMESTAMP '2026-04-14 12:00:00', TIMESTAMP '2026-04-24 12:00:00')
ON CONFLICT ("id") DO UPDATE SET
  "courseId" = EXCLUDED."courseId",
  "title" = EXCLUDED."title",
  "description" = EXCLUDED."description",
  "sortOrder" = EXCLUDED."sortOrder",
  "updatedAt" = EXCLUDED."updatedAt";

INSERT INTO "lessons" ("id", "moduleId", "title", "lessonType", "description", "summary", "thumbnailUrl", "transcript", "streamVideoUrl", "streamEmbedUrl", "streamVideoId", "durationMinutes", "sortOrder", "isRequired", "createdAt", "updatedAt")
VALUES
  ('aaaa5555-aaaa-4aaa-8aaa-aaaaaaaa5555', 'aaaa1111-aaaa-4aaa-8aaa-aaaaaaaa1111', 'Introduction to Quality Fundamentals', 'VIDEO', 'Orientation lesson for staff entering the academy.', 'A concise orientation to how training, evidence, and certification work together inside the academy.', 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80', 'Welcome to Quality Fundamentals. This opening lesson explains why controlled training records matter, how learners move through required content, and what evidence is expected when a course is completed.', 'https://stream.microsoft.com/video/qms-101-intro', NULL, 'stream-qms-101-intro', 40, 1, TRUE, TIMESTAMP '2026-04-12 10:05:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('aaaa6666-aaaa-4aaa-8aaa-aaaaaaaa6666', 'aaaa1111-aaaa-4aaa-8aaa-aaaaaaaa1111', 'Internal QMS Roles', 'VIDEO', 'Responsibilities across quality functions.', 'Maps who owns training, approval, evidence review, and escalation inside the quality system.', 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=1200&q=80', 'In this lesson, learners follow how quality operations, supervisors, administrators, and auditors interact. Each role creates or reviews a different piece of the compliance trail.', 'https://stream.microsoft.com/video/qms-101-roles', NULL, 'stream-qms-101-roles', 100, 2, TRUE, TIMESTAMP '2026-04-12 10:10:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('bbbb5555-bbbb-4bbb-8bbb-bbbbbbbb5555', 'bbbb2222-bbbb-4bbb-8bbb-bbbbbbbb2222', 'Controlled Document Handling', 'VIDEO', 'Handling revisions, access, and approval evidence.', 'A walkthrough of how revisions, approvals, and access restrictions should be handled in a controlled environment.', 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80', 'This lesson follows the path of a controlled document from draft to approval to release. It highlights why uncontrolled copies create audit risk.', 'https://stream.microsoft.com/video/doc-204-control', NULL, 'stream-doc-204-control', 70, 1, TRUE, TIMESTAMP '2026-04-12 11:05:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('cccc5555-cccc-4ccc-8ccc-cccccccc5555', 'cccc3333-cccc-4ccc-8ccc-cccccccc3333', 'Audit Evidence Refresh', 'VIDEO', 'Short refresher for audit readiness posture.', 'Covers the minimum evidence bundle a team should be able to present quickly under audit pressure.', 'https://images.unsplash.com/photo-1521790797524-b2497295b8a0?auto=format&fit=crop&w=1200&q=80', 'Audit readiness depends on fast access to trusted records. This refresher shows what evidence should already exist before an auditor asks for it.', 'https://stream.microsoft.com/video/aud-310-refresh', NULL, 'stream-aud-310-refresh', 48, 1, TRUE, TIMESTAMP '2026-04-15 11:05:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('dddd5555-dddd-4ddd-8ddd-dddddddd5555', 'dddd4444-dddd-4ddd-8ddd-dddddddd4444', 'Supervisor Oversight Signals', 'VIDEO', 'Interpreting team completion and escalation triggers.', 'Teaches supervisors how to intervene early when due dates, attempts, or certificate renewals start slipping.', 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80', 'Supervisors do not need Microsoft 365 admin rights to do their job inside this LMS. They need clear signals, clean evidence, and the ability to coach their team from one place.', 'https://stream.microsoft.com/video/sup-115-signals', NULL, 'stream-sup-115-signals', 55, 1, TRUE, TIMESTAMP '2026-04-14 12:05:00', TIMESTAMP '2026-04-24 12:00:00')
ON CONFLICT ("id") DO UPDATE SET
  "moduleId" = EXCLUDED."moduleId",
  "title" = EXCLUDED."title",
  "lessonType" = EXCLUDED."lessonType",
  "description" = EXCLUDED."description",
  "summary" = EXCLUDED."summary",
  "thumbnailUrl" = EXCLUDED."thumbnailUrl",
  "transcript" = EXCLUDED."transcript",
  "streamVideoUrl" = EXCLUDED."streamVideoUrl",
  "streamEmbedUrl" = EXCLUDED."streamEmbedUrl",
  "streamVideoId" = EXCLUDED."streamVideoId",
  "durationMinutes" = EXCLUDED."durationMinutes",
  "sortOrder" = EXCLUDED."sortOrder",
  "isRequired" = EXCLUDED."isRequired",
  "updatedAt" = EXCLUDED."updatedAt";

INSERT INTO "course_resources" ("id", "courseId", "lessonId", "title", "resourceType", "url", "createdAt")
VALUES
  ('10000000-0000-4000-8000-000000000001', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', NULL, 'QMS Orientation Checklist', 'DOCUMENT_REFERENCE', 'https://example.internal/resources/qms-orientation-checklist.pdf', TIMESTAMP '2026-04-12 10:15:00'),
  ('10000000-0000-4000-8000-000000000002', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'aaaa6666-aaaa-4aaa-8aaa-aaaaaaaa6666', 'Role Mapping Reference', 'DOCUMENT_REFERENCE', 'https://example.internal/resources/qms-role-mapping.pdf', TIMESTAMP '2026-04-12 10:20:00'),
  ('10000000-0000-4000-8000-000000000003', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', NULL, 'Controlled Document SOP', 'DOCUMENT_REFERENCE', 'https://example.internal/resources/controlled-document-sop.pdf', TIMESTAMP '2026-04-12 11:10:00'),
  ('10000000-0000-4000-8000-000000000004', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3', NULL, 'Audit Evidence Request Template', 'DOCUMENT_REFERENCE', 'https://example.internal/resources/audit-evidence-request-template.docx', TIMESTAMP '2026-04-15 11:10:00'),
  ('10000000-0000-4000-8000-000000000005', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd4', NULL, 'Supervisor Escalation Checklist', 'DOCUMENT_REFERENCE', 'https://example.internal/resources/supervisor-escalation-checklist.pdf', TIMESTAMP '2026-04-14 12:10:00')
ON CONFLICT ("id") DO UPDATE SET
  "courseId" = EXCLUDED."courseId",
  "lessonId" = EXCLUDED."lessonId",
  "title" = EXCLUDED."title",
  "resourceType" = EXCLUDED."resourceType",
  "url" = EXCLUDED."url";

INSERT INTO "assessments" ("id", "courseId", "title", "instructions", "passScore", "maxAttempts", "createdAt", "updatedAt")
VALUES
  ('eeee1111-eeee-4eee-8eee-eeeeeeee1111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'Quality Fundamentals Quiz', 'Complete after lessons one and two.', 70, 3, TIMESTAMP '2026-04-12 12:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('eeee2222-eeee-4eee-8eee-eeeeeeee2222', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3', 'Audit Readiness Check', 'Complete after the refresher module.', 80, 2, TIMESTAMP '2026-04-15 12:00:00', TIMESTAMP '2026-04-24 12:00:00')
ON CONFLICT ("id") DO UPDATE SET
  "courseId" = EXCLUDED."courseId",
  "title" = EXCLUDED."title",
  "instructions" = EXCLUDED."instructions",
  "passScore" = EXCLUDED."passScore",
  "maxAttempts" = EXCLUDED."maxAttempts",
  "updatedAt" = EXCLUDED."updatedAt";

INSERT INTO "assessment_questions" ("id", "assessmentId", "questionText", "questionType", "answerOptions", "correctAnswer", "explanation", "sortOrder", "createdAt", "updatedAt")
VALUES
  ('ffff1111-ffff-4fff-8fff-ffffffff1111', 'eeee1111-eeee-4eee-8eee-eeeeeeee1111', 'Which statement best describes QMS training evidence?', 'multiple_choice', '["Email thread", "Recorded completion with assessment evidence", "Verbal confirmation", "Unsigned attendance note"]'::jsonb, 'Recorded completion with assessment evidence', 'Evidence must be structured and auditable.', 1, TIMESTAMP '2026-04-12 12:05:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('ffff1112-ffff-4fff-8fff-ffffffff1112', 'eeee1111-eeee-4eee-8eee-eeeeeeee1111', 'Who is responsible for publishing controlled learning content?', 'multiple_choice', '["Learners", "Course administrators", "External vendors", "Auditors"]'::jsonb, 'Course administrators', 'Publishing sits with the internal authoring and governance role.', 2, TIMESTAMP '2026-04-12 12:06:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('ffff1113-ffff-4fff-8fff-ffffffff1113', 'eeee1111-eeee-4eee-8eee-eeeeeeee1111', 'When should a certificate be issued?', 'multiple_choice', '["Immediately after assignment", "After one lesson is opened", "After required lessons and a passing assessment are complete", "Whenever a manager requests it"]'::jsonb, 'After required lessons and a passing assessment are complete', 'Issuance follows verified course completion.', 3, TIMESTAMP '2026-04-12 12:07:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('ffff2222-ffff-4fff-8fff-ffffffff2222', 'eeee2222-eeee-4eee-8eee-eeeeeeee2222', 'What makes a certificate reviewable during an audit?', 'multiple_choice', '["Private spreadsheet", "Verification identifier and lifecycle state", "A screenshot only", "A manager promise"]'::jsonb, 'Verification identifier and lifecycle state', 'Certificates need a verification and revocation posture.', 1, TIMESTAMP '2026-04-15 12:05:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('ffff2223-ffff-4fff-8fff-ffffffff2223', 'eeee2222-eeee-4eee-8eee-eeeeeeee2222', 'Which record best proves a learner completed required content?', 'multiple_choice', '["A verbal update", "A lesson and attempt trail in the LMS", "An unsigned register", "A department rumor"]'::jsonb, 'A lesson and attempt trail in the LMS', 'A complete LMS trail links content, timing, score, and learner identity.', 2, TIMESTAMP '2026-04-15 12:06:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('ffff2224-ffff-4fff-8fff-ffffffff2224', 'eeee2222-eeee-4eee-8eee-eeeeeeee2222', 'What should happen when evidence is incomplete?', 'multiple_choice', '["Issue the certificate anyway", "Suppress the gap in reports", "Escalate and keep the completion trail open", "Delete the attempt"]'::jsonb, 'Escalate and keep the completion trail open', 'Completion should stay open until the evidence package is actually complete.', 3, TIMESTAMP '2026-04-15 12:07:00', TIMESTAMP '2026-04-24 12:00:00')
ON CONFLICT ("id") DO UPDATE SET
  "assessmentId" = EXCLUDED."assessmentId",
  "questionText" = EXCLUDED."questionText",
  "answerOptions" = EXCLUDED."answerOptions",
  "correctAnswer" = EXCLUDED."correctAnswer",
  "explanation" = EXCLUDED."explanation",
  "sortOrder" = EXCLUDED."sortOrder",
  "updatedAt" = EXCLUDED."updatedAt";

INSERT INTO "course_assignments" ("id", "courseId", "userId", "assignedById", "mandatory", "dueAt", "assignedAt", "completedAt", "status", "createdAt", "updatedAt")
VALUES
  ('aaaa7777-aaaa-4aaa-8aaa-aaaaaaaa7777', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', TRUE, TIMESTAMP '2026-04-20 17:00:00', TIMESTAMP '2026-04-12 13:00:00', TIMESTAMP '2026-04-18 15:00:00', 'COMPLETED', TIMESTAMP '2026-04-12 13:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('bbbb7777-bbbb-4bbb-8bbb-bbbbbbbb7777', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', TRUE, TIMESTAMP '2026-04-29 17:00:00', TIMESTAMP '2026-04-19 09:00:00', NULL, 'IN_PROGRESS', TIMESTAMP '2026-04-19 09:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('cccc7777-cccc-4ccc-8ccc-cccccccc7777', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', FALSE, NULL, TIMESTAMP '2026-04-21 10:00:00', NULL, 'ASSIGNED', TIMESTAMP '2026-04-21 10:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('dddd7777-dddd-4ddd-8ddd-dddddddd7777', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '55555555-5555-4555-8555-555555555555', '33333333-3333-4333-8333-333333333333', TRUE, TIMESTAMP '2026-04-18 17:00:00', TIMESTAMP '2026-04-12 13:00:00', NULL, 'OVERDUE', TIMESTAMP '2026-04-12 13:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('eeee7777-eeee-4eee-8eee-eeeeeeee7777', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3', '66666666-6666-4666-8666-666666666666', '33333333-3333-4333-8333-333333333333', TRUE, TIMESTAMP '2026-05-03 17:00:00', TIMESTAMP '2026-04-19 10:00:00', NULL, 'IN_PROGRESS', TIMESTAMP '2026-04-19 10:00:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('ffff7777-ffff-4fff-8fff-ffffffff7777', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd4', '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333', TRUE, TIMESTAMP '2026-05-06 17:00:00', TIMESTAMP '2026-04-18 11:00:00', NULL, 'IN_PROGRESS', TIMESTAMP '2026-04-18 11:00:00', TIMESTAMP '2026-04-24 12:00:00')
ON CONFLICT ("courseId", "userId") DO UPDATE SET
  "assignedById" = EXCLUDED."assignedById",
  "mandatory" = EXCLUDED."mandatory",
  "dueAt" = EXCLUDED."dueAt",
  "assignedAt" = EXCLUDED."assignedAt",
  "completedAt" = EXCLUDED."completedAt",
  "status" = EXCLUDED."status",
  "updatedAt" = EXCLUDED."updatedAt";

INSERT INTO "lesson_progress" ("id", "userId", "lessonId", "status", "watchSeconds", "lastViewedAt", "completedAt", "createdAt", "updatedAt")
VALUES
  ('aaaa8888-aaaa-4aaa-8aaa-aaaaaaaa8888', '11111111-1111-4111-8111-111111111111', 'aaaa5555-aaaa-4aaa-8aaa-aaaaaaaa5555', 'COMPLETED', 2400, TIMESTAMP '2026-04-18 10:00:00', TIMESTAMP '2026-04-18 10:00:00', TIMESTAMP '2026-04-12 13:10:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('bbbb8888-bbbb-4bbb-8bbb-bbbbbbbb8888', '11111111-1111-4111-8111-111111111111', 'aaaa6666-aaaa-4aaa-8aaa-aaaaaaaa6666', 'COMPLETED', 6000, TIMESTAMP '2026-04-18 11:15:00', TIMESTAMP '2026-04-18 11:15:00', TIMESTAMP '2026-04-12 13:20:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('cccc8888-cccc-4ccc-8ccc-cccccccc8888', '11111111-1111-4111-8111-111111111111', 'bbbb5555-bbbb-4bbb-8bbb-bbbbbbbb5555', 'IN_PROGRESS', 1200, TIMESTAMP '2026-04-24 09:00:00', NULL, TIMESTAMP '2026-04-19 09:10:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('dddd8888-dddd-4ddd-8ddd-dddddddd8888', '55555555-5555-4555-8555-555555555555', 'aaaa5555-aaaa-4aaa-8aaa-aaaaaaaa5555', 'IN_PROGRESS', 900, TIMESTAMP '2026-04-18 09:30:00', NULL, TIMESTAMP '2026-04-12 13:20:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('eeee8888-eeee-4eee-8eee-eeeeeeee8888', '66666666-6666-4666-8666-666666666666', 'cccc5555-cccc-4ccc-8ccc-cccccccc5555', 'COMPLETED', 2880, TIMESTAMP '2026-04-23 16:00:00', TIMESTAMP '2026-04-23 16:00:00', TIMESTAMP '2026-04-19 10:15:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('ffff8888-ffff-4fff-8fff-ffffffff8888', '22222222-2222-4222-8222-222222222222', 'dddd5555-dddd-4ddd-8ddd-dddddddd5555', 'IN_PROGRESS', 1800, TIMESTAMP '2026-04-22 14:30:00', NULL, TIMESTAMP '2026-04-18 11:15:00', TIMESTAMP '2026-04-24 12:00:00')
ON CONFLICT ("userId", "lessonId") DO UPDATE SET
  "status" = EXCLUDED."status",
  "watchSeconds" = EXCLUDED."watchSeconds",
  "lastViewedAt" = EXCLUDED."lastViewedAt",
  "completedAt" = EXCLUDED."completedAt",
  "updatedAt" = EXCLUDED."updatedAt";

INSERT INTO "assessment_attempts" ("id", "assessmentId", "courseId", "userId", "attemptNumber", "score", "passed", "submittedAt", "createdAt")
VALUES
  ('aaaa9999-aaaa-4aaa-8aaa-aaaaaaaa9999', 'eeee1111-eeee-4eee-8eee-eeeeeeee1111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '11111111-1111-4111-8111-111111111111', 1, 100, TRUE, TIMESTAMP '2026-04-18 12:00:00', TIMESTAMP '2026-04-18 12:00:00'),
  ('bbbb9999-bbbb-4bbb-8bbb-bbbbbbbb9999', 'eeee2222-eeee-4eee-8eee-eeeeeeee2222', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3', '66666666-6666-4666-8666-666666666666', 1, 100, TRUE, TIMESTAMP '2026-04-23 16:20:00', TIMESTAMP '2026-04-23 16:20:00')
ON CONFLICT ("assessmentId", "userId", "attemptNumber") DO UPDATE SET
  "score" = EXCLUDED."score",
  "passed" = EXCLUDED."passed",
  "submittedAt" = EXCLUDED."submittedAt";

INSERT INTO "assessment_attempt_answers" ("id", "attemptId", "questionId", "selectedAnswer", "isCorrect", "createdAt")
VALUES
  ('aaaa0000-aaaa-4aaa-8aaa-aaaaaaaa0000', 'aaaa9999-aaaa-4aaa-8aaa-aaaaaaaa9999', 'ffff1111-ffff-4fff-8fff-ffffffff1111', 'Recorded completion with assessment evidence', TRUE, TIMESTAMP '2026-04-18 12:00:00'),
  ('aaaa0001-aaaa-4aaa-8aaa-aaaaaaaa0001', 'aaaa9999-aaaa-4aaa-8aaa-aaaaaaaa9999', 'ffff1112-ffff-4fff-8fff-ffffffff1112', 'Course administrators', TRUE, TIMESTAMP '2026-04-18 12:00:00'),
  ('aaaa0002-aaaa-4aaa-8aaa-aaaaaaaa0002', 'aaaa9999-aaaa-4aaa-8aaa-aaaaaaaa9999', 'ffff1113-ffff-4fff-8fff-ffffffff1113', 'After required lessons and a passing assessment are complete', TRUE, TIMESTAMP '2026-04-18 12:00:00'),
  ('bbbb0000-bbbb-4bbb-8bbb-bbbbbbbb0000', 'bbbb9999-bbbb-4bbb-8bbb-bbbbbbbb9999', 'ffff2222-ffff-4fff-8fff-ffffffff2222', 'Verification identifier and lifecycle state', TRUE, TIMESTAMP '2026-04-23 16:20:00'),
  ('bbbb0001-bbbb-4bbb-8bbb-bbbbbbbb0001', 'bbbb9999-bbbb-4bbb-8bbb-bbbbbbbb9999', 'ffff2223-ffff-4fff-8fff-ffffffff2223', 'A lesson and attempt trail in the LMS', TRUE, TIMESTAMP '2026-04-23 16:20:00'),
  ('bbbb0002-bbbb-4bbb-8bbb-bbbbbbbb0002', 'bbbb9999-bbbb-4bbb-8bbb-bbbbbbbb9999', 'ffff2224-ffff-4fff-8fff-ffffffff2224', 'Escalate and keep the completion trail open', TRUE, TIMESTAMP '2026-04-23 16:20:00')
ON CONFLICT ("id") DO UPDATE SET
  "selectedAnswer" = EXCLUDED."selectedAnswer",
  "isCorrect" = EXCLUDED."isCorrect";

INSERT INTO "certificates" ("id", "userId", "courseId", "certificateNumber", "verificationToken", "issuedAt", "expiresAt", "revokedAt", "revokedById", "fileUrl", "createdAt", "updatedAt")
VALUES
  ('cccc9999-cccc-4ccc-8ccc-cccccccc9999', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'CERT-QMS-2026-001', 'verify-qms-2026-001', TIMESTAMP '2026-04-18 12:05:00', TIMESTAMP '2027-04-18 12:05:00', NULL, NULL, '/verify/verify-qms-2026-001/certificate.pdf', TIMESTAMP '2026-04-18 12:05:00', TIMESTAMP '2026-04-24 12:00:00'),
  ('dddd9999-dddd-4ddd-8ddd-dddddddd9999', '66666666-6666-4666-8666-666666666666', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3', 'CERT-AUD-2026-002', 'verify-aud-2026-002', TIMESTAMP '2026-04-23 16:25:00', TIMESTAMP '2026-11-23 16:25:00', NULL, NULL, '/verify/verify-aud-2026-002/certificate.pdf', TIMESTAMP '2026-04-23 16:25:00', TIMESTAMP '2026-04-24 12:00:00')
ON CONFLICT ("id") DO UPDATE SET
  "certificateNumber" = EXCLUDED."certificateNumber",
  "verificationToken" = EXCLUDED."verificationToken",
  "issuedAt" = EXCLUDED."issuedAt",
  "expiresAt" = EXCLUDED."expiresAt",
  "revokedAt" = EXCLUDED."revokedAt",
  "revokedById" = EXCLUDED."revokedById",
  "fileUrl" = EXCLUDED."fileUrl",
  "updatedAt" = EXCLUDED."updatedAt";

INSERT INTO "learning_streaks" ("id", "userId", "currentStreak", "longestStreak", "lastActivityDate", "lastEmailQueuedAt", "createdAt", "updatedAt")
VALUES
  ('12121212-1212-4121-8121-121212121212', '11111111-1111-4111-8111-111111111111', 3, 5, TIMESTAMP '2026-04-24 00:00:00', TIMESTAMP '2026-04-24 09:00:00', TIMESTAMP '2026-04-20 09:00:00', TIMESTAMP '2026-04-24 09:00:00')
ON CONFLICT ("userId") DO UPDATE SET
  "currentStreak" = EXCLUDED."currentStreak",
  "longestStreak" = EXCLUDED."longestStreak",
  "lastActivityDate" = EXCLUDED."lastActivityDate",
  "lastEmailQueuedAt" = EXCLUDED."lastEmailQueuedAt",
  "updatedAt" = EXCLUDED."updatedAt";

INSERT INTO "email_notifications" ("id", "userId", "recipientEmail", "subject", "body", "status", "metadata", "queuedAt")
VALUES
  ('34343434-3434-4343-8343-343434343434', '11111111-1111-4111-8111-111111111111', 'ada.nnaji@nafdac.local', '3-day learning streak', 'Hello Ada Nnaji,\n\nYou kept your QMS Academy learning streak alive with activity on QMS-101.\nCurrent streak: 3 days.\nBest streak: 5 days.\n\nKeep the rhythm going by opening your next assigned lesson today.', 'QUEUED', '{"type":"learning_streak","courseCode":"QMS-101","currentStreak":3}'::jsonb, TIMESTAMP '2026-04-24 09:00:00')
ON CONFLICT ("id") DO UPDATE SET
  "recipientEmail" = EXCLUDED."recipientEmail",
  "subject" = EXCLUDED."subject",
  "body" = EXCLUDED."body",
  "status" = EXCLUDED."status",
  "metadata" = EXCLUDED."metadata",
  "queuedAt" = EXCLUDED."queuedAt";

INSERT INTO "audit_logs" ("id", "actorUserId", "action", "entityType", "entityId", "metadata", "ipAddress", "createdAt")
VALUES
  ('eeee9999-eeee-4eee-8eee-eeeeeeee9999', '33333333-3333-4333-8333-333333333333', 'course.published', 'course', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '{"code":"QMS-101"}'::jsonb, '10.0.0.10', TIMESTAMP '2026-04-12 10:00:00'),
  ('ffff9999-ffff-4fff-8fff-ffffffff9999', '11111111-1111-4111-8111-111111111111', 'assessment.submitted', 'assessment', 'eeee1111-eeee-4eee-8eee-eeeeeeee1111', '{"score":100,"passed":true}'::jsonb, '10.0.0.21', TIMESTAMP '2026-04-18 12:00:00'),
  ('11119999-1111-4111-8111-111111119999', '33333333-3333-4333-8333-333333333333', 'certificate.issued', 'certificate', 'cccc9999-cccc-4ccc-8ccc-cccccccc9999', '{"certificateNumber":"CERT-QMS-2026-001"}'::jsonb, '10.0.0.10', TIMESTAMP '2026-04-18 12:05:00')
ON CONFLICT ("id") DO UPDATE SET
  "actorUserId" = EXCLUDED."actorUserId",
  "action" = EXCLUDED."action",
  "entityType" = EXCLUDED."entityType",
  "entityId" = EXCLUDED."entityId",
  "metadata" = EXCLUDED."metadata",
  "ipAddress" = EXCLUDED."ipAddress",
  "createdAt" = EXCLUDED."createdAt";

COMMIT;
