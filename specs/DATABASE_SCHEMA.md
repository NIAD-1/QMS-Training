# Database Schema

## Database Choice
Use PostgreSQL as the primary relational database.

Why PostgreSQL:
- strong relational modeling for courses, assignments, progress, and certificates
- reliable constraints for compliance records
- good reporting support for dashboards and audit queries
- JSON support where flexible metadata is still useful

## Core Tables

### users
| field | notes |
| --- | --- |
| id | UUID primary key |
| employee_id | optional internal staff identifier |
| name | full display name |
| email | unique work email |
| role | learner, supervisor, admin, auditor |
| department | reporting department or unit |
| manager_id | nullable self-reference to users.id |
| status | active or inactive |
| created_at | timestamp |
| updated_at | timestamp |

### courses
| field | notes |
| --- | --- |
| id | UUID primary key |
| code | unique course code |
| title | course title |
| description | course summary |
| category | compliance grouping |
| status | draft, published, archived |
| created_by | users.id |
| published_at | nullable timestamp |
| archived_at | nullable timestamp |
| created_at | timestamp |
| updated_at | timestamp |

### course_modules
| field | notes |
| --- | --- |
| id | UUID primary key |
| course_id | courses.id |
| title | module title |
| description | nullable |
| sort_order | integer display order |
| created_at | timestamp |
| updated_at | timestamp |

### lessons
| field | notes |
| --- | --- |
| id | UUID primary key |
| module_id | course_modules.id |
| title | lesson title |
| lesson_type | video, reading, slide_deck, or document |
| description | nullable |
| summary | nullable learner-facing short summary |
| content_body | nullable text content for reading lessons |
| slide_deck_url | nullable PowerPoint, SharePoint, OneDrive, or Office embed URL |
| resource_url | nullable controlled document or reference link |
| stream_video_url | nullable but required for video lessons |
| stream_embed_url | nullable Stream embed URL for in-platform playback |
| stream_video_id | nullable stable reference |
| duration_minutes | nullable integer |
| sort_order | integer display order |
| is_required | boolean |
| created_at | timestamp |
| updated_at | timestamp |

### course_resources
| field | notes |
| --- | --- |
| id | UUID primary key |
| course_id | nullable courses.id |
| lesson_id | nullable lessons.id |
| title | resource label |
| resource_type | link or document_reference |
| url | target URL |
| created_at | timestamp |

### course_assignments
| field | notes |
| --- | --- |
| id | UUID primary key |
| course_id | courses.id |
| user_id | users.id |
| assigned_by | users.id |
| mandatory | boolean |
| due_at | nullable timestamp |
| assigned_at | timestamp |
| completed_at | nullable timestamp |
| status | assigned, in_progress, completed, overdue, expired |
| created_at | timestamp |
| updated_at | timestamp |

### notifications
| field | notes |
| --- | --- |
| id | UUID primary key or deterministic event key |
| user_id | users.id |
| title | notification title |
| body | notification detail |
| href | nullable in-app destination |
| tone | info, success, warning |
| read_at | nullable timestamp |
| metadata | JSONB event context |
| created_at | timestamp |

### training_sessions
| field | notes |
| --- | --- |
| id | UUID primary key |
| course_id | courses.id |
| title | live session title |
| summary | nullable session overview |
| starts_at | timestamp |
| ends_at | nullable timestamp |
| timezone | display timezone |
| trainer_name | nullable trainer/facilitator name |
| teams_join_url | nullable Teams meeting or webinar join URL |
| teams_meeting_id | nullable Microsoft Graph meeting/webinar id |
| attendance_code | nullable trainer-shared attendance code |
| status | scheduled, completed, cancelled |
| recording_url | nullable OneDrive/Stream launch URL |
| recording_embed_url | nullable Stream/SharePoint embed URL |
| created_by | users.id |
| created_at | timestamp |
| updated_at | timestamp |

### training_registrations
| field | notes |
| --- | --- |
| id | UUID primary key |
| session_id | training_sessions.id |
| course_id | courses.id |
| user_id | users.id |
| status | registered, attended, cancelled |
| registered_at | timestamp |
| updated_at | timestamp |

### training_attendance
| field | notes |
| --- | --- |
| id | UUID primary key |
| session_id | training_sessions.id |
| course_id | courses.id |
| user_id | users.id |
| signed_at | timestamp |
| source | portal or graph_attendance_report |

### trainer_evaluations
| field | notes |
| --- | --- |
| id | UUID primary key |
| session_id | training_sessions.id |
| course_id | courses.id |
| user_id | users.id |
| content_rating | 1-5 |
| trainer_rating | 1-5 |
| usefulness_rating | 1-5 |
| comments | nullable |
| submitted_at | timestamp |

### lesson_progress
| field | notes |
| --- | --- |
| id | UUID primary key |
| user_id | users.id |
| lesson_id | lessons.id |
| status | not_started, in_progress, completed |
| watch_seconds | nullable integer |
| last_viewed_at | nullable timestamp |
| completed_at | nullable timestamp |
| created_at | timestamp |
| updated_at | timestamp |

### assessments
| field | notes |
| --- | --- |
| id | UUID primary key |
| course_id | courses.id |
| title | assessment title |
| instructions | nullable |
| pass_score | integer percentage |
| max_attempts | nullable integer |
| created_at | timestamp |
| updated_at | timestamp |

### assessment_questions
| field | notes |
| --- | --- |
| id | UUID primary key |
| assessment_id | assessments.id |
| question_text | question body |
| question_type | multiple_choice for MVP |
| answer_options | JSONB array |
| correct_answer | stored answer key |
| explanation | nullable review text |
| sort_order | integer |
| created_at | timestamp |
| updated_at | timestamp |

### assessment_attempts
| field | notes |
| --- | --- |
| id | UUID primary key |
| assessment_id | assessments.id |
| course_id | courses.id |
| user_id | users.id |
| attempt_number | integer |
| score | integer percentage |
| passed | boolean |
| submitted_at | timestamp |
| created_at | timestamp |

### assessment_attempt_answers
| field | notes |
| --- | --- |
| id | UUID primary key |
| attempt_id | assessment_attempts.id |
| question_id | assessment_questions.id |
| selected_answer | learner answer snapshot |
| is_correct | boolean |
| created_at | timestamp |

### certificates
| field | notes |
| --- | --- |
| id | UUID primary key |
| user_id | users.id |
| course_id | courses.id |
| certificate_number | unique human-readable identifier |
| verification_token | unique verification token |
| issued_at | timestamp |
| expires_at | nullable timestamp |
| revoked_at | nullable timestamp |
| revoked_by | nullable users.id |
| file_url | nullable rendered file location |
| created_at | timestamp |
| updated_at | timestamp |

### audit_logs
| field | notes |
| --- | --- |
| id | UUID primary key |
| actor_user_id | nullable users.id |
| action | event name |
| entity_type | course, assignment, assessment, certificate, user, session |
| entity_id | related record id |
| metadata | JSONB context payload |
| ip_address | nullable request origin |
| created_at | timestamp |

## Relationships
- users -> course_assignments -> courses
- users -> notifications
- courses -> course_modules -> lessons
- courses -> training_sessions -> training_registrations
- training_sessions -> training_attendance
- training_sessions -> trainer_evaluations
- courses -> assessments -> assessment_questions
- users -> lesson_progress -> lessons
- users -> assessment_attempts -> assessments
- users -> certificates -> courses
- users -> audit_logs

## Derived Views Recommended
Use views or query-layer aggregations for:
- course completion percentage per learner
- overdue mandatory assignments
- team completion status by supervisor
- certificate issuance history
- audit-ready evidence bundles

## Constraints And Indexes
- unique index on users.email
- unique index on courses.code
- unique index on certificates.certificate_number
- unique index on certificates.verification_token
- composite unique index on course_assignments(course_id, user_id)
- composite unique index on lesson_progress(user_id, lesson_id)
- composite unique index on assessment_attempts(assessment_id, user_id, attempt_number)
- composite unique index on training_registrations(session_id, user_id)
- composite unique index on training_attendance(session_id, user_id)
- composite unique index on trainer_evaluations(session_id, user_id)
- indexes on notifications(user_id, read_at, created_at)
- indexes on due_at, status, department, manager_id, submitted_at, and created_at for reporting
- indexes on training_sessions(course_id, starts_at), training_registrations(user_id), and training_attendance(session_id)
