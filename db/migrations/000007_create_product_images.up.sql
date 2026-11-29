CREATE TABLE product_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID NOT NULL
        REFERENCES products(id),

    image_url TEXT NOT NULL,
    alt_text VARCHAR(200),

    sort_order INTEGER NOT NULL DEFAULT 0
        CHECK (sort_order >= 0),

    is_primary BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_images_product_id
ON product_images(product_id);

CREATE UNIQUE INDEX idx_images_primary
ON product_images(product_id)
WHERE is_primary = TRUE;