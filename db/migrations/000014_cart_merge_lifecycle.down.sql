DROP INDEX IF EXISTS idx_carts_active_guest_token;

UPDATE carts
SET status = 'converted'
WHERE status = 'merged';

ALTER TABLE carts DROP CONSTRAINT IF EXISTS carts_status_check;
ALTER TABLE carts
    ADD CONSTRAINT carts_status_check CHECK (status IN ('active', 'converted'));
