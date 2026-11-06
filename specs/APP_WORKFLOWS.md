# Application Workflows

## Learner Completion Flow
1. Learner signs in.
2. Learner lands on a role-aware home page with only the modules they are allowed to use.
3. Learner opens assigned training or the course catalogue.
4. Learner opens a course room and follows the guided section reader.
5. Learner watches Stream video, reads text content, reviews a PowerPoint deck, or opens a controlled document.
6. Learner marks each required section complete and moves to the next section.
7. Learner takes the assessment.
8. If the pass score is met, the course assignment is marked complete.
9. The system issues a certificate and stores the record in the learner profile.

## Admin Authoring Flow
1. Admin signs in and opens course management.
2. Admin creates a draft course.
3. Admin adds the first module and chooses the first lesson format: Stream video, reading text, PowerPoint/SharePoint deck, or document link.
4. Admin adds any additional modules, lessons, Stream links, text sections, slide deck URLs, and supporting resources.
5. Admin creates the assessment and pass threshold.
6. Admin publishes the course.
7. Admin assigns the course to one or more learners with a due date or completion window in days.

## Supervisor Monitoring Flow
1. Supervisor signs in.
2. Supervisor opens the team completion view.
3. Supervisor reviews in-progress, completed, and overdue assignments.
4. Supervisor follows up on staff with expiring or overdue training.

## Auditor Evidence Flow
1. Auditor signs in.
2. Auditor searches for a learner, course, or certificate.
3. Auditor reviews assignment history, lesson completion, assessment outcomes, and certificate state.
4. Auditor exports or records the evidence needed for compliance review.

## Retraining Flow
1. An assignment reaches its due date or certificate expiry threshold.
2. The system flags incomplete assignments as overdue.
3. The overdue course is removed from the learner's active course catalog.
4. The overdue record remains against the learner for reporting and audit.
5. Admin can reassign the course or extend the due date based on policy.

## Live Training Flow
1. Admin or training officer schedules a session for a course and selects Jitsi, Teams, or a live stream.
2. The session stores its provider, schedule, trainer, audience policy, and attendance code. Jitsi room names are generated using a cryptographically secure random value.
3. Learners see scheduled sessions in the live-training queue and receive notifications.
4. Learners register or, for private sessions, request or redeem access.
5. The organizer starts the session from Course Studio. The session transitions to `LIVE`; start alerts are sent once.
6. Participants enter through the Academy session page. Jitsi access tokens are issued only after server-side session authorization.
7. Learners sign attendance in the LMS using the trainer-shared attendance code and submit trainer evaluation after attending.
8. The organizer completes the session, recording the actual completion time.
9. Admin attaches the approved recording URL after the provider finishes processing it.
10. Learners are notified when the replay is available.

See `docs/jitsi-operations.md` for Jitsi authentication, deployment configuration, and operating procedures.

## Notification Flow
1. Course assignments create in-app notifications for assigned learners.
2. Live session scheduling creates in-app notifications for learners assigned to the course.
3. Live session registration creates confirmation notifications.
4. Recording broadcast jobs create replay notifications.
5. Assignment expiry creates overdue notifications and removes the course from active learner access.
