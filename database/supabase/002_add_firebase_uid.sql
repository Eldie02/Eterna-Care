-- ============================================================================
-- EternaCare — Non-Destructive Migration 002: Link Firebase Auth UID on users
-- ============================================================================

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS firebase_uid TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uk_users_firebase_uid'
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT uk_users_firebase_uid UNIQUE (firebase_uid);
  END IF;
END $$;
