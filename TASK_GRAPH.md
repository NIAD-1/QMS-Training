# Task Graph

## Stream 1: Product Foundation
1. Lock architecture, security, and integration constraints
2. Finalize schema and API contracts
3. Confirm design tokens and reusable component rules

## Stream 2: Platform Bootstrap
1. Create the single `apps/web` application shell
2. Wire database access and migration flow
3. Establish test harnesses for unit, integration, and e2e layers

## Stream 3: Identity And Access
1. Implement sign-in flow
2. Add role-based navigation and route protection
3. Map learner, supervisor, admin, and auditor capabilities

## Stream 4: Learning Delivery
1. Build course catalog and course detail pages
2. Build module and lesson rendering
3. Embed Microsoft Stream lessons
4. Record learner progress and completion status

## Stream 5: Assessment Engine
1. Build assessment authoring
2. Build learner quiz experience
3. Store attempts, answers, scores, and pass/fail outcomes

## Stream 6: Certification And Compliance
1. Generate certificates after verified completion
2. Store certificate metadata and verification keys
3. Expose compliance evidence and overdue reporting
4. Add retraining and expiry support where required

## Stream 7: Reporting And Operations
1. Learner dashboard
2. Supervisor team dashboard
3. Admin management dashboard
4. Auditor evidence and audit log views

## Dependency Notes
- assessment delivery depends on published courses and assignments
- certificates depend on progress completion and passed assessments
- supervisor and auditor reporting depend on reliable audit logs and assignment state
- Microsoft expansion depends on stable internal workflows first
