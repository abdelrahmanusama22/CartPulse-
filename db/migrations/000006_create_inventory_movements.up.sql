CREATE TABLE inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    variant_id UUID NOT NULL
        REFERENCES product_variants(id),

    movement_type VARCHAR(20) NOT NULL
        CHECK (movement_type IN (
            'restock',
            'adjustment',
            'reserve',
            'release',
            'commit'
        )),

    quantity INTEGER NOT NULL CHECK (quantity <> 0),

    reason TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_movements_variant_id
ON inventory_movements(variant_id);