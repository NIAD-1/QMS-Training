# NAFDAC QMS Academy

NAFDAC QMS Academy is an internal learning and compliance platform for delivering, tracking, and proving Quality Management System training across NAFDAC.

The MVP is intentionally narrow:
- one role-based web application
- one relational database
- Microsoft Stream as the video source
- compliance-friendly progress, assessment, and certificate records

## Product Goals
- Centralize QMS training delivery
- Track assigned and overdue training
- Record assessment outcomes and issue certificates
- Improve audit readiness with reliable evidence trails

## What The MVP Includes
- secure sign-in with role-based access
- learner dashboard and assigned training view
- course catalog, modules, lessons, and embedded Microsoft Stream videos
- quizzes and pass/fail scoring
- progress tracking at lesson and course level
- certificate issuance and verification
- supervisor, admin, and auditor reporting views

## What The MVP Does Not Include
- public marketplace access
- external learners
- custom video hosting or uploads
- separate microservices for each domain
- advanced AI copilots
- full Teams, SharePoint, Power Automate, or Power BI workflows

## Source Of Truth
- Product requirements: `specs/PRD.md`
- User needs: `specs/USER_STORIES.md`
- Workflows: `specs/APP_WORKFLOWS.md`
- API shape: `specs/API_SPEC.md`
- Data model: `specs/DATABASE_SCHEMA.md`
- Architecture: `specs/SYSTEM_ARCHITECTURE.md`
- Security: `specs/SECURITY.md`
- Microsoft integration boundaries: `specs/M365_INTEGRATION.md`
- Design direction: `design/`

## Repository Shape
- `apps/web/`: single role-based product application
- `db/`: schema, migrations, and seed ownership
- `specs/`: product and technical source documents
- `design/`: UI system and experience direction
- `tests/`: unit, integration, and end-to-end test layers
- `agents/`: optional role guides for agent-assisted delivery

## Delivery Rule
This repository should evolve as a modular monolith first. New folders should exist only when they own real code, data, or documentation.
