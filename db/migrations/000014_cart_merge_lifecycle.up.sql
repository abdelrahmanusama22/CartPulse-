-- Allow 'merged' status on carts and scope guest_token uniqueness to active carts only.
ALTER TABLE carts DROP CONSTRAINT IF EXISTS carts_status_check;
ALTER TABLE carts
    ADD CONSTRAINT carts_status_check CHECK (status IN ('active', 'converted', 'merged'));

ALTER TABLE carts DROP CONSTRAINT IF EXISTS carts_guest_token_key;

CREATE UNIQUE INDEX IF NOT EXISTS idx_carts_active_guest_token
ON carts(guest_token)
WHERE status = 'active' AND guest_token IS NOT NULL;
