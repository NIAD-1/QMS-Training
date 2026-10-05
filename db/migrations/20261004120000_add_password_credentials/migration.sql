-- Create a first-class password credential table instead of overloading magic_tokens
-- or users.employeeId for password hashes.
CREATE TABLE IF NOT EXISTS "password_credentials" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "salt" TEXT NOT NULL,
  "algorithm" TEXT NOT NULL DEFAULT 'pbkdf2-sha512',
  "iterations" INTEGER NOT NULL DEFAULT 100000,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "password_credentials_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "password_credentials_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "password_credentials_userId_key" ON "password_credentials"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "password_credentials_email_key" ON "password_credentials"("email");
CREATE INDEX IF NOT EXISTS "password_credentials_email_idx" ON "password_credentials"("email");

-- Backfill legacy credentials that were stored as magic token rows.
INSERT INTO "password_credentials" ("userId", "email", "salt", "passwordHash", "createdAt", "updatedAt", "lastChangedAt")
SELECT DISTINCT ON (mt."userId")
  mt."userId",
  lower(mt."email"),
  split_part(mt."token", ':', 2),
  split_part(mt."token", ':', 3),
  mt."createdAt",
  CURRENT_TIMESTAMP,
  mt."createdAt"
FROM "magic_tokens" mt
WHERE mt."userId" IS NOT NULL
  AND mt."token" LIKE 'pwd:%'
  AND split_part(mt."token", ':', 2) <> ''
  AND split_part(mt."token", ':', 3) <> ''
ON CONFLICT ("userId") DO NOTHING;

-- Backfill legacy credentials stored in users.employeeId when no magic token
-- credential is available.
INSERT INTO "password_credentials" ("userId", "email", "salt", "passwordHash", "createdAt", "updatedAt", "lastChangedAt")
SELECT
  u."id",
  lower(u."email"),
  split_part(u."employeeId", ':', 2),
  split_part(u."employeeId", ':', 3),
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "users" u
WHERE u."employeeId" LIKE 'pwd:%'
  AND split_part(u."employeeId", ':', 2) <> ''
  AND split_part(u."employeeId", ':', 3) <> ''
ON CONFLICT ("userId") DO NOTHING;
