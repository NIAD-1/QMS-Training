# Enterprise Readiness Notes

This product is shaped as a stateless LMS application backed by PostgreSQL and Microsoft-hosted media.

## Microsoft Stream video handling

Videos should stay in Microsoft Stream on SharePoint or OneDrive. The LMS stores only:

- the Stream launch URL
- the Stream embed URL
- optional video ID metadata
- learner progress, assessment, and certificate records

The video binary is not stored in the LMS database. Playback inside the LMS requires a Stream embed URL and depends on the learner having permission to view the underlying Microsoft-hosted video.

## 5,000+ staff concurrency posture

For thousands of staff, the deployment should use:

- multiple stateless Next.js app instances behind a load balancer
- PostgreSQL connection pooling
- managed PostgreSQL with read replicas for reporting-heavy workloads
- database-backed sessions or a shared session store before production SSO rollout
- CDN caching for static assets and generated certificate downloads where policy allows
- queue-based email delivery from `email_notifications`
- scheduled workers for reminder, streak, and expiry jobs
- observability for latency, error rate, queue age, and database saturation
- scheduled assignment expiry using `POST /api/jobs/expire-assignments` so overdue courses disappear from staff access without losing the audit record

## Learner layout performance

Learner dashboard routes run in the authenticated `(home)` route group and reuse the topbar-only shell. This keeps trainee pages full-width and avoids mounting the heavier sidebar navigation used by operational admin/audit views.

Server Components aggregate learner catalogue, mandatory training, and learning-record data before rendering. The browser receives precomputed progress percentages, status labels, deadline labels, expiration timestamps, and category groupings instead of stitching multiple collections together client-side.

Firestore reads intentionally avoid compound `orderBy` query patterns in the MVP. Data access functions fetch simple filtered snapshots and sort deterministically in the Next.js server runtime, reducing deployment dependence on manually maintained composite indexes.

## Email streak delivery

Learning streak messages are queued in `email_notifications`. A secured job endpoint can process the queue through `EMAIL_WEBHOOK_URL`, allowing delivery through Graph, SMTP relay, Logic Apps, or another enterprise mail service without blocking learner progress actions.

## Live Teams training

Live instructor-led training should use Teams for the real-time meeting and the LMS for the operational record:

- the LMS stores the Teams join URL, schedule, registrations, attendance, trainer evaluations, and recording metadata
- the dashboard feed shows upcoming live sessions and Teams join links for active assigned courses
- in-app notifications alert learners about new assignments, live sessions, registration confirmation, overdue records, and recording availability
- Teams/OneDrive/SharePoint store the meeting, chat, transcript, and recording files
- after a session ends, the recording link or Stream embed URL can be attached to the session for replay inside the course page
- recording announcements are queued as broadcast jobs and expanded into individual email notifications by `POST /api/jobs/email-broadcasts`
- Graph-based meeting creation and attendance synchronization require Microsoft tenant admin consent and application access policy configuration

The Teams meeting itself should be launched from the LMS into Teams or Teams on the web rather than treated as a normal embeddable video iframe. Post-session Stream/SharePoint recording embeds are the correct in-platform replay surface.

## Certificate PDFs

Certificates are generated on demand from the verification record. The database stores the certificate metadata and verification token, not a binary PDF blob.
