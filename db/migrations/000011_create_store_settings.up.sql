CREATE TABLE store_settings (
    id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    store_name TEXT NOT NULL DEFAULT 'Vayro',
    contact_email TEXT NOT NULL DEFAULT 'hello@vayro.example',
    currency TEXT NOT NULL DEFAULT 'EGP',
    timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
    standard_shipping_minor BIGINT NOT NULL DEFAULT 6500 CHECK (standard_shipping_minor >= 0),
    free_shipping_threshold_minor BIGINT NOT NULL DEFAULT 200000 CHECK (free_shipping_threshold_minor >= 0),
    low_stock_threshold INTEGER NOT NULL DEFAULT 10 CHECK (low_stock_threshold >= 0),
    cod_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO store_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;
