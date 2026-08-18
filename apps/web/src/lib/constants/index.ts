/**
 * Application-wide constants for the NAFDAC QMS Academy platform.
 * These values replace magic numbers and provide centralized configuration.
 */

// ── Course Progress & Completion ─────────────────────────────

/**
 * Minimum percentage of video duration that must be watched to mark a lesson as complete.
 * Default: 95% (allows 5% tolerance for network issues or user skipping)
 */
export const VIDEO_COMPLETION_THRESHOLD = 0.95

/**
 * Interval in milliseconds for sending progress heartbeat updates to the server.
 * Default: 15 seconds - balances accuracy with server load.
 */
export const PROGRESS_HEARTBEAT_INTERVAL_MS = 15_000

/**
 * Minimum time in milliseconds before a lesson can be marked as complete.
 * Prevents users from instantly completing long lessons.
 * Default: 5 seconds
 */
export const MINIMUM_LESSON_WATCH_TIME_MS = 5_000

// ── Assessment Configuration ─────────────────────────────────

/**
 * Default maximum number of attempts allowed for assessments.
 * Null means unlimited attempts.
 */
export const DEFAULT_ASSESSMENT_MAX_ATTEMPTS = 3

/**
 * Default passing score percentage for assessments.
 * Can be overridden per-assessment.
 */
export const DEFAULT_ASSESSMENT_PASS_SCORE = 70

/**
 * Cooldown period in milliseconds between assessment attempts.
 * Prevents rapid-fire guessing.
 * Default: 60 seconds
 */
export const ASSESSMENT_COOLDOWN_MS = 60_000

// ── Certificate & Expiry ─────────────────────────────────────

/**
 * Default number of days after which certificates expire.
 * Null means certificates never expire.
 * Common values: 365 (1 year), 730 (2 years), null (never)
 */
export const DEFAULT_CERTIFICATE_EXPIRY_DAYS = 365

/**
 * Default number of days given to learners to complete assigned courses.
 * Null means no deadline.
 */
export const DEFAULT_COURSE_DEADLINE_DAYS = 30

// ── Learning Streak Configuration ────────────────────────────

/**
 * Minimum learning activity duration in minutes to count toward daily streak.
 */
export const STREAK_MINIMUM_ACTIVITY_MINUTES = 5

/**
 * Hour of day (in UTC) when streak reset check runs.
 * 0 = midnight UTC
 */
export const STREAK_RESET_HOUR_UTC = 0

// ── Rate Limiting ────────────────────────────────────────────

/**
 * Maximum number of assessment submissions per hour per user.
 * Prevents abuse and spam.
 */
export const RATE_LIMIT_ASSESSMENT_SUBMISSIONS_PER_HOUR = 10

/**
 * Maximum number of certificate generation requests per hour per user.
 */
export const RATE_LIMIT_CERTIFICATE_GENERATION_PER_HOUR = 5

/**
 * Maximum number of email notifications sent per minute globally.
 * Prevents email service overload.
 */
export const RATE_LIMIT_EMAIL_PER_MINUTE = 60

// ── Pagination & Limits ──────────────────────────────────────

/**
 * Default number of items per page in paginated lists.
 */
export const DEFAULT_PAGE_SIZE = 20

/**
 * Maximum number of items that can be requested in a single page.
 */
export const MAX_PAGE_SIZE = 100

/**
 * Maximum number of modules allowed per course.
 */
export const MAX_MODULES_PER_COURSE = 50

/**
 * Maximum number of lessons allowed per module.
 */
export const MAX_LESSONS_PER_MODULE = 100

/**
 * Maximum number of questions allowed per assessment.
 */
export const MAX_QUESTIONS_PER_ASSESSMENT = 50

// ── File Upload Limits ───────────────────────────────────────

/**
 * Maximum file upload size in bytes (10MB).
 */
export const MAX_FILE_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024

/**
 * Allowed file extensions for document uploads.
 */
export const ALLOWED_DOCUMENT_EXTENSIONS = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx']

/**
 * Allowed file extensions for image uploads.
 */
export const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp']

// ── Session & Security ───────────────────────────────────────

/**
 * Session timeout in milliseconds (8 hours).
 */
export const SESSION_TIMEOUT_MS = 8 * 60 * 60 * 1000

/**
 * CSRF token validity in milliseconds (1 hour).
 */
export const CSRF_TOKEN_VALIDITY_MS = 60 * 60 * 1000

// ── Email Configuration ──────────────────────────────────────

/**
 * Batch size for processing queued email notifications.
 */
export const EMAIL_BATCH_SIZE = 50

/**
 * Delay in milliseconds between email batches.
 */
export const EMAIL_BATCH_DELAY_MS = 1000

// ── Audit Log Retention ──────────────────────────────────────

/**
 * Number of days to retain audit logs.
 * Compliance requirement: typically 7 years for regulated industries.
 */
export const AUDIT_LOG_RETENTION_DAYS = 365 * 7

// ── Cache Configuration ──────────────────────────────────────

/**
 * Default cache TTL (time-to-live) in seconds for course data.
 */
export const CACHE_TTL_COURSE_DATA_SECONDS = 300 // 5 minutes

/**
 * Cache TTL for user progress data.
 * Shorter TTL to ensure near-real-time updates.
 */
export const CACHE_TTL_USER_PROGRESS_SECONDS = 60 // 1 minute

// ── Feature Flags ────────────────────────────────────────────

/**
 * Enable/disable peer-graded assignments feature.
 */
export const FEATURE_PEER_GRADED_ASSIGNMENTS = false

/**
 * Enable/disable discussion forums feature.
 */
export const FEATURE_DISCUSSION_FORUMS = false

/**
 * Enable/disable A/B testing framework.
 */
export const FEATURE_AB_TESTING = false

/**
 * Enable/disable offline mode support.
 */
export const FEATURE_OFFLINE_MODE = false

// ── External Service Timeouts ────────────────────────────────

/**
 * Timeout in milliseconds for Firebase Firestore operations.
 */
export const FIRESTORE_TIMEOUT_MS = 5000

/**
 * Timeout in milliseconds for email sending operations.
 */
export const EMAIL_SEND_TIMEOUT_MS = 10000

/**
 * Timeout in milliseconds for external API calls.
 */
export const EXTERNAL_API_TIMEOUT_MS = 5000
