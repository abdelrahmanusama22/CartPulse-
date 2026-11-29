-- Revert Google OAuth 2.0 columns from users table.
ALTER TABLE users
    DROP COLUMN IF EXISTS avatar_url,
    DROP COLUMN IF EXISTS google_sub,
    DROP COLUMN IF EXISTS auth_provider;

UPDATE users
SET password_hash = ''
WHERE password_hash IS NULL;

ALTER TABLE users
    ALTER COLUMN password_hash SET NOT NULL;
