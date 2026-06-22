Product Requirements Document

Product Name

NAFDAC QMS Academy

Product Vision

A Microsoft-integrated internal learning and compliance portal for delivering, tracking, and improving Quality Management System (QMS) training across NAFDAC.

The platform acts as:

Internal learning portal

Compliance training tracker

Certification platform

QMS knowledge hub

Foundation for future Microsoft 365 integration

Problem Statement

Current internal training can be fragmented across departments, email chains, meetings, shared documents, and informal knowledge transfer.

Challenges:

No central training experience

Limited visibility into completion status

Manual tracking of compliance training

Difficult audit evidence collection

Training materials not easily discoverable

Inconsistent retraining workflows

Goals

Primary Goals

Centralize internal QMS training

Track training completion and competency

Deliver structured learning paths

Automate certification issuance

Improve audit readiness

Secondary Goals

Provide searchable QMS knowledge access

Improve retraining management

Support Microsoft 365 collaboration later

Users

Learners

Staff taking internal training.

Needs:

Access assigned courses

Watch training videos

Take assessments

Earn certificates

Track progress

Supervisors

Need to:

Monitor team training completion

View competency gaps

Approve required training

Administrators

Need to:

Create and manage courses

Assign trainings

View reports

Manage assessments

Issue/revoke certificates

Quality Managers / Auditors

Need to:

Verify compliance records

Review training evidence

Monitor audit readiness

MVP Scope

Included

Microsoft login (or placeholder auth)

Course catalog

Learning paths

Microsoft Stream embedded video lessons

Assessments/quizzes

Certificates

Learner dashboard

Admin dashboard

Progress tracking

Reporting basics

Not in MVP

Public marketplace

External learners

Complex AI copilots

Full Power Platform workflows

Advanced competency analytics

Mobile app

Core Features

Authentication

Secure login

Role-based access

Staff / Admin roles

Course Management

Each course includes:

Title

Description

Modules

Lessons

Embedded Microsoft Stream videos

Text-based reading sections

PowerPoint or SharePoint slide deck links

Supporting documents

Assessments

Assessments

Support:

Multiple choice

Pass thresholds

Completion checks

Scores

Certificates

On completion:

Generate certificate

Track issue date

Store completion record

Dashboards

Learner dashboard:

Role-aware home modules

Assigned trainings

Progress

Certificates

Due trainings

Admin dashboard:

Completion metrics

Course management

Assignment controls

Video Architecture Decision

Training videos are NOT stored inside application.

Video source:
Microsoft Stream

Application stores:

Stream links

Stream IDs

Metadata only

Viewing progress

Application does not manage:

Video uploads

Video storage

Media processing

Success Metrics

Target:

80%+ training completion rates

Reduced manual training tracking

Faster audit evidence retrieval

Increased training visibility

Future Phases

Phase 2

AI training assistant

SOP search

Enhanced analytics

Phase 3

Teams integration

SharePoint integration

Power Automate workflows

Power BI dashboards
