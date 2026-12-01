-- Private Tamper-Evident Order Ledger (Hash-Chained + HMAC-SHA256 Signed)
CREATE TABLE order_ledger_blocks (
    block_index BIGINT PRIMARY KEY CHECK (block_index >= 1),
    order_id UUID NOT NULL UNIQUE REFERENCES orders(id) ON DELETE RESTRICT,
    order_number TEXT NOT NULL,
    order_hash TEXT NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL,
    previous_hash TEXT NOT NULL,
    block_hash TEXT NOT NULL,
    hmac_signature TEXT NOT NULL
);

CREATE INDEX idx_order_ledger_blocks_order_id ON order_ledger_blocks(order_id);
