# Microsoft 365 Integration

## Integration Principle
Microsoft services should support the platform, not define the platform.

For MVP, the application remains the source of truth for training structure, assignments, progress, assessments, and certificates.

## MVP Integration Scope
### Microsoft Stream
Use Microsoft Stream as the external video source.

Store only:
- Stream video URL
- Stream video ID
- lesson-level metadata needed to render content

Do not build:
- video upload features
- video transcoding features
- media storage features

### PowerPoint, SharePoint, And OneDrive Content
Use SharePoint or OneDrive links for slide decks and controlled document references.

Store only:
- PowerPoint or Office embed URL
- controlled document or reference URL
- learner-facing title, summary, and lesson order

Do not store:
- PowerPoint binary files in the LMS database
- SharePoint document binaries
- OneDrive recording files

Reading lessons may store text content directly in the LMS because the text is part of the course structure rather than a Microsoft-hosted media asset.

### Authentication
Authentication may start with placeholder auth.
When available, Microsoft Entra ID becomes the preferred identity provider.

Entra integration must:
- authenticate the user
- provide a stable identity claim for user matching
- map the user to an internal application role

## Live Training Integration Scope
Microsoft Teams can support instructor-led training, but the LMS remains the operational record.

The platform should store:
- Teams join URL
- Teams meeting or webinar ID when Graph integration is approved
- session schedule, trainer, attendance code, registration, attendance, and trainer evaluation records
- post-session recording launch URL and Stream/SharePoint embed URL

The platform should not store:
- Teams meeting media
- Teams chat history
- OneDrive or SharePoint recording binaries

When Microsoft Graph tenant consent is available, the application can create calendar-backed Teams meetings or webinars, read attendance reports, and attach the recording metadata after the meeting. Until then, admins can paste Teams links and recording embed URLs manually.

## Deferred Integrations
The following remain outside the core build unless a specific workflow proves they are required:
- SharePoint document sync
- Power Automate approval flows
- Power BI reporting
- Viva Learning packaging

## Ownership Boundaries
### Application Owns
- courses, modules, lessons, and assessments
- course assignments and due dates
- learner progress
- certificate issuance and verification
- audit logs and compliance evidence

### Microsoft Owns
- Stream video storage and playback infrastructure
- SharePoint, OneDrive, and Office file rendering for slide decks and controlled documents
- Entra authentication and identity claims
- future collaboration surfaces such as Teams or SharePoint

## Validation Rules
- every published Stream lesson must include a valid URL
- where available, the Stream video ID should be captured separately for stable reference
- broken or unauthorized Stream links must block course publish

## Future Expansion Path
### Phase 2
- Entra ID role and profile sync
- Teams notifications for assignment reminders
- Teams live-session scheduling, registration, attendance synchronization, and recording metadata capture

### Phase 3
- SharePoint links for controlled supporting documents
- Power BI reporting on top of application data
- Power Automate hooks for administrative workflows

## Design Constraint
No Microsoft integration should force the application into a multi-app or microservice architecture before the core learning and compliance workflows are stable.
