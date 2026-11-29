-- name: CreateUser :one
INSERT INTO users (email, password_hash, full_name, auth_provider)
VALUES ($1, $2, $3, 'local')
RETURNING id, email, password_hash, full_name, status, auth_provider, google_sub, avatar_url, created_at, updated_at;

-- name: CreateGoogleUser :one
INSERT INTO users (email, password_hash, full_name, auth_provider, google_sub, avatar_url)
VALUES ($1, NULL, $2, 'google', $3, $4)
RETURNING id, email, password_hash, full_name, status, auth_provider, google_sub, avatar_url, created_at, updated_at;

-- name: GetUserByEmail :one
SELECT id, email, password_hash, full_name, status, auth_provider, google_sub, avatar_url, created_at, updated_at
FROM users
WHERE email = $1;

-- name: GetUserByGoogleSub :one
SELECT id, email, password_hash, full_name, status, auth_provider, google_sub, avatar_url, created_at, updated_at
FROM users
WHERE google_sub = $1;

-- name: LinkGoogleAccount :one
UPDATE users
SET google_sub = $2,
    avatar_url = COALESCE(NULLIF($3::text, ''), avatar_url),
    updated_at = NOW()
WHERE id = $1
RETURNING id, email, password_hash, full_name, status, auth_provider, google_sub, avatar_url, created_at, updated_at;

-- name: GetUserByID :one
SELECT id, email, password_hash, full_name, status, auth_provider, google_sub, avatar_url, created_at, updated_at
FROM users
WHERE id = $1;

-- name: GetStaffMembershipByUserID :one
SELECT user_id, role, permissions, is_active, created_at, updated_at
FROM staff_memberships
WHERE user_id = $1;

-- name: CreateSession :one
INSERT INTO sessions (user_id, token_hash, scope, csrf_token, ip_address, user_agent, expires_at)
VALUES ($1, $2, $3, $4, $5, $6, $7)
RETURNING id, user_id, token_hash, scope, csrf_token, ip_address, user_agent, expires_at, revoked_at, created_at;

-- name: GetActiveSessionByTokenHash :one
SELECT
    s.id,
    s.user_id,
    s.token_hash,
    s.scope,
    s.csrf_token,
    s.ip_address,
    s.user_agent,
    s.expires_at,
    s.revoked_at,
    s.created_at,
    u.email,
    u.full_name,
    u.status AS user_status,
    u.auth_provider,
    u.avatar_url,
    u.created_at AS user_created_at,
    u.updated_at AS user_updated_at
FROM sessions s
JOIN users u ON u.id = s.user_id
WHERE s.token_hash = $1
  AND s.scope = $2
  AND s.revoked_at IS NULL
  AND s.expires_at > NOW();

-- name: RevokeSessionByTokenHash :exec
UPDATE sessions
SET revoked_at = NOW()
WHERE token_hash = $1
  AND scope = $2
  AND revoked_at IS NULL;
