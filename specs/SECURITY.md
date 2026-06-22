# Security

## Security Objectives
- protect internal training and staff data
- enforce role-based access
- preserve reliable compliance evidence
- prevent unauthorized certificate issuance or tampering
- keep Microsoft integration boundaries explicit

## Authentication Model
MVP supports either:
- placeholder internal authentication for early delivery
- Microsoft Entra ID when tenant access is ready

Rules:
- authentication must produce a server-validated session
- no client-only role trust
- user identity must be mapped to an internal application role

## Authorization Model
Supported roles:
- learner
- supervisor
- admin
- auditor

Access rules:
- learners can view only their own assignments, progress, attempts, and certificates
- supervisors can view team-level completion and overdue status for their reporting line
- admins can manage courses, assignments, assessments, and certificates
- auditors can view evidence and audit records without editing learning content

## Session Handling
- use secure, httpOnly, sameSite cookies for session state
- expire sessions after inactivity
- rotate session identifiers after login events where possible
- invalidate sessions on logout

## Data Protection
- store only required staff and training data
- encrypt data in transit with HTTPS
- encrypt database storage using platform controls
- avoid storing secrets in source code or client bundles
- limit personally identifiable data shown in reports to the minimum necessary

## Audit Logging
The system must log security- and compliance-relevant actions, including:
- sign-in and sign-out events
- course publish and archive actions
- assignment creation and due date changes
- assessment submission and scoring
- certificate issuance, revocation, and verification checks
- privileged admin changes

Each audit entry should capture:
- actor
- action
- target entity type
- target entity id
- timestamp
- request context where appropriate

## Certificate Controls
- certificate numbers must be unique
- verification tokens must be unguessable
- revocation status must be queryable
- certificate issuance must happen only after validated completion rules

## Integration Controls
- Microsoft Stream URLs and IDs must be validated before publish
- external embeds must use approved domains only
- Microsoft credentials and secrets must be kept in environment or secret stores, never committed

## Operational Controls
- separate development, staging, and production configuration
- principle of least privilege for database and admin access
- backup and restore plan for training records and certificates
- change logging for schema and deployment updates

## Minimum Security Test Cases
- unauthorized users cannot access admin routes
- learners cannot read other learners' progress or certificates
- supervisors cannot see staff outside their reporting scope
- auditors cannot mutate training content
- certificate issuance cannot be triggered without meeting completion conditions
