CREATE TABLE IF NOT EXISTS "MessageUsage" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "createdAt" timestamp NOT NULL,
  "userId" uuid NOT NULL REFERENCES "User"("id")
);

CREATE INDEX IF NOT EXISTS "MessageUsage_userId_createdAt_idx" ON "MessageUsage" ("userId", "createdAt");
