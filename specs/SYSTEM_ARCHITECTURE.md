# System Architecture

## Architecture Style
NAFDAC QMS Academy should start as a modular monolith.

That means:
- one deployable web application
- one relational database
- clear domain boundaries inside the app
- optional background jobs for reminders and certificate processing

This approach fits the current MVP better than a microservice architecture because the platform has one product surface, one primary data model, and a small set of tightly related workflows.

## Core System Context
- Users: learners, supervisors, admins, auditors
- Application: role-based internal learning portal
- Data store: PostgreSQL
- External content sources: Microsoft Stream for video, SharePoint/OneDrive for slide decks and controlled documents
- Identity: placeholder auth first, Microsoft Entra ID when available
- Background work: reminders, retraining flags, certificate generation

## Domain Modules
### 1. Auth
Responsibilities:
- sign-in and sign-out
- session validation
- role resolution
- route protection

### 2. Users
Responsibilities:
- staff profile data
- department and manager relationships
- role metadata

### 3. Courses
Responsibilities:
- course authoring
- modules and lessons
- resources and publish state

### 4. Learning
Responsibilities:
- assigned training view
- lesson playback surface
- progress tracking
- course completion status

### 5. Assessments
Responsibilities:
- quiz definitions
- questions and options
- learner attempts
- scoring and pass/fail logic

### 6. Certificates
Responsibilities:
- certificate issuance
- verification identifiers
- expiry or revocation support

### 7. Reporting
Responsibilities:
- learner progress summaries
- supervisor team completion status
- admin completion and overdue metrics

### 8. Audit
Responsibilities:
- evidence history
- actor and action tracking
- export-ready compliance records

### 9. Integrations
Responsibilities:
- Microsoft Stream embedding and metadata validation
- future Entra, SharePoint, Teams, and Power Platform boundaries

## Deployment Topology
- `apps/web`: UI and server-side application logic
- `db`: schema, migrations, and seed data
- background worker: optional process triggered by scheduled jobs or queue events

## App Router Layout Topology
The web app uses two authenticated route groups so learner pages are not forced through the heavier administrative sidebar layout.

- `(home)`: full-width trainee dashboard routes such as `/dashboard`, `/dashboard/catalogue`, `/dashboard/mandatory`, and `/dashboard/progress`
- `(portal)`: operational routes such as course delivery, administration, audit, team oversight, certificates, and notifications

Both route groups reuse `AppShell`, but `(home)` passes `hideSidebar` so the topbar remains persistent while the trainee pages render in a fluid `portal-main-full` workspace. This keeps the learner home fast and visually simple without duplicating authentication or shell logic.

## Data Flow Summary
1. Admin creates and publishes a course.
2. Admin assigns the course to users.
3. Learner signs in and opens assigned content.
4. Learner completes Stream videos, text readings, slide deck sections, document references, and assessments.
5. The application records progress and attempts in PostgreSQL.
6. When completion criteria are met, the application issues a certificate.
7. Reporting and audit views read from the same relational source of truth.

## Key Decisions
- Store Microsoft Stream metadata only, never video assets.
- Store text lesson content and external deck/document URLs as lesson metadata, never Microsoft-hosted media binaries.
- Keep learner and admin experiences in the same app behind RBAC.
- Prefer computed reporting views over duplicated summary tables in early MVP.
- Prefer server-side aggregation in React Server Components for learner catalogue, mandatory training, and progress pages.
- Avoid Firestore compound-index coupling in MVP by using simple filtered reads and deterministic server-side sorting for dashboard/reporting lists.
- Add background jobs only for asynchronous work that improves reliability.

## Rejected For MVP
- separate admin app
- separate Teams app
- one service per domain
- custom media storage pipeline
- AI copilots in the critical path
- full Power Platform workflow dependence

## Extraction Path
If scale or team boundaries later demand it, the first extraction candidates are:
- reporting jobs
- notification delivery
- certificate rendering

Until then, domain isolation inside one codebase is the preferred path.
