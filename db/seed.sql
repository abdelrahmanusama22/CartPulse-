-- VAYRO Local Development & Graduation Demo Seed (100% Idempotent)
-- Safe to run repeatedly; existing rows are preserved via ON CONFLICT DO NOTHING.

-- 1. Categories
INSERT INTO categories (id, name, slug, description)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'T-shirts', 't-shirts', 'Heavyweight everyday tees and tops.'),
    ('11111111-1111-1111-1111-111111111112', 'Hoodies', 'hoodies', 'Brushed cotton fleece hoodies and sweatshirts.'),
    ('11111111-1111-1111-1111-111111111113', 'Trousers', 'trousers', 'Relaxed straight-leg and utility trousers.'),
    ('11111111-1111-1111-1111-111111111114', 'Shirts', 'shirts', 'Structured brushed canvas overshirts.'),
    ('11111111-1111-1111-1111-111111111115', 'Accessories', 'accessories', 'Canvas totes, caps, and everyday carry.')
ON CONFLICT (id) DO NOTHING;

-- Collections
INSERT INTO collections (id, name, slug, description)
VALUES
    ('22222222-2222-2222-2222-222222222222', 'The essentials', 'essentials', 'Core VAYRO wardrobe pieces.'),
    ('22222222-2222-2222-2222-222222222223', 'The everyday edit', 'the-everyday-edit', 'Collection 01 seasonal staples.')
ON CONFLICT (id) DO NOTHING;

-- 2. Signature VAYRO Active Products (all 4 Figma showcase pieces)
INSERT INTO products (id, category_id, collection_id, name, slug, description, price_minor, status)
VALUES
    (
        '33333333-3333-3333-3333-333333333301',
        '11111111-1111-1111-1111-111111111111',
        '22222222-2222-2222-2222-222222222223',
        'Essential boxy tee',
        'essential-boxy-tee',
        'A little more room. A little more weight. Our everyday tee is cut from 280gsm combed cotton with a relaxed, boxy shape.',
        89000,
        'active'
    ),
    (
        '33333333-3333-3333-3333-333333333302',
        '11111111-1111-1111-1111-111111111112',
        '22222222-2222-2222-2222-222222222222',
        'Everyday heavyweight hoodie',
        'everyday-heavyweight-hoodie',
        '460gsm brushed cotton fleece in garment-washed charcoal with a double-lined hood and dropped shoulders.',
        189000,
        'active'
    ),
    (
        '33333333-3333-3333-3333-333333333303',
        '11111111-1111-1111-1111-111111111113',
        '22222222-2222-2222-2222-222222222223',
        'Relaxed straight-leg trouser',
        'relaxed-straight-leg-trouser',
        'Structured organic cotton twill trousers with deep front pleats and an effortless straight-leg drape.',
        149000,
        'active'
    ),
    (
        '33333333-3333-3333-3333-333333333304',
        '11111111-1111-1111-1111-111111111114',
        '22222222-2222-2222-2222-222222222223',
        'Studio overshirt',
        'studio-overshirt',
        'Brushed cotton canvas overshirt with twin utility chest pockets and matte horn buttons, cut for layering.',
        169000,
        'active'
    )
ON CONFLICT (slug) DO NOTHING;

-- Variants for all 4 products
INSERT INTO product_variants (id, product_id, sku, color, size, is_active)
VALUES
    ('44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333301', 'VYR-TEE-001-S', 'Chalk', 'S', TRUE),
    ('44444444-4444-4444-4444-444444444402', '33333333-3333-3333-3333-333333333301', 'VYR-TEE-001-M', 'Chalk', 'M', TRUE),
    ('44444444-4444-4444-4444-444444444403', '33333333-3333-3333-3333-333333333301', 'VYR-TEE-001-L', 'Chalk', 'L', TRUE),
    ('44444444-4444-4444-4444-444444444404', '33333333-3333-3333-3333-333333333302', 'VYR-HOD-002-M', 'Charcoal', 'M', TRUE),
    ('44444444-4444-4444-4444-444444444405', '33333333-3333-3333-3333-333333333302', 'VYR-HOD-002-L', 'Charcoal', 'L', TRUE),
    ('44444444-4444-4444-4444-444444444406', '33333333-3333-3333-3333-333333333303', 'VYR-TRS-003-M', 'Olive', 'M', TRUE),
    ('44444444-4444-4444-4444-444444444407', '33333333-3333-3333-3333-333333333303', 'VYR-TRS-003-L', 'Olive', 'L', TRUE),
    ('44444444-4444-4444-4444-444444444408', '33333333-3333-3333-3333-333333333304', 'VYR-SHR-004-M', 'Stone', 'M', TRUE),
    ('44444444-4444-4444-4444-444444444409', '33333333-3333-3333-3333-333333333304', 'VYR-SHR-004-L', 'Stone', 'L', TRUE)
ON CONFLICT (sku) DO NOTHING;

-- Inventory Levels (includes intentional low-stock on Trouser to showcase stock alerts)
INSERT INTO inventory_levels (id, variant_id, on_hand, reserved, low_stock_threshold)
VALUES
    ('55555555-5555-5555-5555-555555555501', '44444444-4444-4444-4444-444444444401', 34, 0, 10),
    ('55555555-5555-5555-5555-555555555502', '44444444-4444-4444-4444-444444444402', 48, 0, 10),
    ('55555555-5555-5555-5555-555555555503', '44444444-4444-4444-4444-444444444403', 42, 0, 10),
    ('55555555-5555-5555-5555-555555555504', '44444444-4444-4444-4444-444444444404', 22, 0, 10),
    ('55555555-5555-5555-5555-555555555505', '44444444-4444-4444-4444-444444444405', 20, 0, 10),
    ('55555555-5555-5555-5555-555555555506', '44444444-4444-4444-4444-444444444406', 5, 0, 10),
    ('55555555-5555-5555-5555-555555555507', '44444444-4444-4444-4444-444444444407', 3, 0, 10),
    ('55555555-5555-5555-5555-555555555508', '44444444-4444-4444-4444-444444444408', 18, 0, 10),
    ('55555555-5555-5555-5555-555555555509', '44444444-4444-4444-4444-444444444409', 14, 0, 10)
ON CONFLICT (variant_id) DO NOTHING;

-- Primary & Detail Product Images (using local generated storefront assets)
INSERT INTO product_images (id, product_id, image_url, alt_text, sort_order, is_primary)
VALUES
    ('66666666-6666-6666-6666-666666666601', '33333333-3333-3333-3333-333333333301', '/images/essential-boxy-tee.jpg', 'Essential boxy tee in Chalk', 0, TRUE),
    ('66666666-6666-6666-6666-666666666602', '33333333-3333-3333-3333-333333333301', '/images/essential-boxy-tee-detail.jpg', 'Essential boxy tee ribbed collar detail', 1, FALSE),
    ('66666666-6666-6666-6666-666666666603', '33333333-3333-3333-3333-333333333302', '/images/everyday-heavyweight-hoodie.jpg', 'Everyday heavyweight hoodie in Charcoal', 0, TRUE),
    ('66666666-6666-6666-6666-666666666604', '33333333-3333-3333-3333-333333333303', '/images/relaxed-cargo-trouser.jpg', 'Relaxed straight-leg trouser in Olive', 0, TRUE),
    ('66666666-6666-6666-6666-666666666605', '33333333-3333-3333-3333-333333333304', '/images/studio-overshirt.jpg', 'Studio overshirt in Stone', 0, TRUE)
ON CONFLICT (id) DO NOTHING;

-- 3. Staff Owner Account (Development only: admin@vayro.local / Admin123!)
INSERT INTO users (id, email, password_hash, full_name, status)
VALUES (
    '99999999-9999-9999-9999-999999999901',
    'admin@vayro.local',
    '$argon2id$v=19$m=65536,t=3,p=2$P1t75f64fJvINqWjooCUNQ$ez/qOQHFFleTftW/vqazfs15HgJi2KaRZ6/wazvLVQE',
    'VAYRO Store Owner',
    'active'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO staff_memberships (user_id, role, permissions, is_active)
VALUES (
    '99999999-9999-9999-9999-999999999901',
    'owner',
    ARRAY[
        'catalog.read',
        'catalog.write',
        'inventory.adjust',
        'orders.read',
        'orders.write',
        'orders.fulfill',
        'orders.refund',
        'customers.read',
        'discounts.read',
        'discounts.write',
        'analytics.read',
        'settings.read',
        'settings.write',
        'staff.manage'
    ],
    TRUE
)
ON CONFLICT (user_id) DO UPDATE
SET permissions = EXCLUDED.permissions;

-- 4. Seed Discounts (Idempotent)
INSERT INTO discounts (id, code, discount_type, value, min_order_minor, max_uses, used_count, status)
VALUES
    ('77777777-7777-7777-7777-777777777701', 'WELCOME10', 'percentage', 10, 50000, 200, 48, 'active'),
    ('77777777-7777-7777-7777-777777777702', 'THEWEEKENDEDIT', 'percentage', 15, 150000, 100, 26, 'active'),
    ('77777777-7777-7777-7777-777777777703', 'VAYRO10', 'percentage', 10, 0, NULL, 12, 'active'),
    ('77777777-7777-7777-7777-777777777704', 'FIRSTORDER', 'fixed', 10000, 80000, 120, 120, 'paused')
ON CONFLICT (code) DO NOTHING;

-- 5. Historical Demo Orders (12 orders across current + previous period for rich Overview charts)
INSERT INTO orders (
    id, order_number, customer_email, customer_name, customer_phone,
    payment_method, payment_status, fulfillment_status,
    subtotal_minor, shipping_minor, discount_minor, total_minor,
    discount_code, created_at, updated_at
)
VALUES
    ('88888888-8888-8888-8888-888888888801', 'VY-2048', 'nour.ahmed@example.com', 'Nour Ahmed', '01012345601', 'card', 'paid', 'unfulfilled', 278000, 0, 27800, 250200, 'WELCOME10', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
    ('88888888-8888-8888-8888-888888888802', 'VY-2047', 'omar.hassan@example.com', 'Omar Hassan', '01012345602', 'card', 'paid', 'processing', 189000, 6500, 0, 195500, NULL, NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days'),
    ('88888888-8888-8888-8888-888888888803', 'VY-2046', 'salma.mostafa@example.com', 'Salma Mostafa', '01012345603', 'cod', 'pending', 'unfulfilled', 238000, 0, 0, 238000, NULL, NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days'),
    ('88888888-8888-8888-8888-888888888804', 'VY-2045', 'youssef.ali@example.com', 'Youssef Ali', '01012345604', 'card', 'paid', 'shipped', 169000, 6500, 0, 175500, NULL, NOW() - INTERVAL '5 days', NOW() - INTERVAL '4 days'),
    ('88888888-8888-8888-8888-888888888805', 'VY-2044', 'mariam.adel@example.com', 'Mariam Adel', '01012345605', 'card', 'paid', 'delivered', 258000, 0, 0, 258000, NULL, NOW() - INTERVAL '7 days', NOW() - INTERVAL '5 days'),
    ('88888888-8888-8888-8888-888888888806', 'VY-2043', 'adam.samir@example.com', 'Adam Samir', '01012345606', 'card', 'paid', 'shipped', 338000, 0, 50700, 287300, 'THEWEEKENDEDIT', NOW() - INTERVAL '10 days', NOW() - INTERVAL '9 days'),
    ('88888888-8888-8888-8888-888888888807', 'VY-2042', 'farah.mahmoud@example.com', 'Farah Mahmoud', '01012345607', 'card', 'refunded', 'cancelled', 89000, 6500, 0, 95500, NULL, NOW() - INTERVAL '12 days', NOW() - INTERVAL '11 days'),
    ('88888888-8888-8888-8888-888888888808', 'VY-2041', 'nour.ahmed@example.com', 'Nour Ahmed', '01012345601', 'card', 'paid', 'delivered', 149000, 6500, 0, 155500, NULL, NOW() - INTERVAL '16 days', NOW() - INTERVAL '14 days'),
    ('88888888-8888-8888-8888-888888888809', 'VY-2040', 'omar.hassan@example.com', 'Omar Hassan', '01012345602', 'cod', 'paid', 'delivered', 278000, 0, 0, 278000, NULL, NOW() - INTERVAL '21 days', NOW() - INTERVAL '19 days'),
    ('88888888-8888-8888-8888-888888888810', 'VY-2039', 'karim.tarek@example.com', 'Karim Tarek', '01012345608', 'card', 'paid', 'delivered', 358000, 0, 35800, 322200, 'WELCOME10', NOW() - INTERVAL '25 days', NOW() - INTERVAL '23 days'),
    -- Previous 30-day baseline orders for real period-over-period KPI deltas
    ('88888888-8888-8888-8888-888888888811', 'VY-2038', 'mariam.adel@example.com', 'Mariam Adel', '01012345605', 'card', 'paid', 'delivered', 189000, 6500, 0, 195500, NULL, NOW() - INTERVAL '36 days', NOW() - INTERVAL '34 days'),
    ('88888888-8888-8888-8888-888888888812', 'VY-2037', 'youssef.ali@example.com', 'Youssef Ali', '01012345604', 'cod', 'paid', 'delivered', 238000, 0, 0, 238000, NULL, NOW() - INTERVAL '44 days', NOW() - INTERVAL '42 days')
ON CONFLICT (order_number) DO NOTHING;

INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, sku, size, color, unit_price_minor, quantity, line_total_minor)
VALUES
    ('88888888-1111-8888-8888-888888888801', '88888888-8888-8888-8888-888888888801', '33333333-3333-3333-3333-333333333301', '44444444-4444-4444-4444-444444444402', 'Essential boxy tee', 'VYR-TEE-001-M', 'M', 'Chalk', 89000, 1, 89000),
    ('88888888-1111-8888-8888-888888888802', '88888888-8888-8888-8888-888888888801', '33333333-3333-3333-3333-333333333302', '44444444-4444-4444-4444-444444444404', 'Everyday heavyweight hoodie', 'VYR-HOD-002-M', 'M', 'Charcoal', 189000, 1, 189000),
    ('88888888-1111-8888-8888-888888888803', '88888888-8888-8888-8888-888888888802', '33333333-3333-3333-3333-333333333302', '44444444-4444-4444-4444-444444444405', 'Everyday heavyweight hoodie', 'VYR-HOD-002-L', 'L', 'Charcoal', 189000, 1, 189000),
    ('88888888-1111-8888-8888-888888888804', '88888888-8888-8888-8888-888888888803', '33333333-3333-3333-3333-333333333301', '44444444-4444-4444-4444-444444444401', 'Essential boxy tee', 'VYR-TEE-001-S', 'S', 'Chalk', 89000, 1, 89000),
    ('88888888-1111-8888-8888-888888888805', '88888888-8888-8888-8888-888888888803', '33333333-3333-3333-3333-333333333303', '44444444-4444-4444-4444-444444444406', 'Relaxed straight-leg trouser', 'VYR-TRS-003-M', 'M', 'Olive', 149000, 1, 149000),
    ('88888888-1111-8888-8888-888888888806', '88888888-8888-8888-8888-888888888804', '33333333-3333-3333-3333-333333333304', '44444444-4444-4444-4444-444444444408', 'Studio overshirt', 'VYR-SHR-004-M', 'M', 'Stone', 169000, 1, 169000),
    ('88888888-1111-8888-8888-888888888807', '88888888-8888-8888-8888-888888888805', '33333333-3333-3333-3333-333333333301', '44444444-4444-4444-4444-444444444402', 'Essential boxy tee', 'VYR-TEE-001-M', 'M', 'Chalk', 89000, 1, 89000),
    ('88888888-1111-8888-8888-888888888808', '88888888-8888-8888-8888-888888888805', '33333333-3333-3333-3333-333333333304', '44444444-4444-4444-4444-444444444409', 'Studio overshirt', 'VYR-SHR-004-L', 'L', 'Stone', 169000, 1, 169000),
    ('88888888-1111-8888-8888-888888888809', '88888888-8888-8888-8888-888888888806', '33333333-3333-3333-3333-333333333302', '44444444-4444-4444-4444-444444444404', 'Everyday heavyweight hoodie', 'VYR-HOD-002-M', 'M', 'Charcoal', 189000, 1, 189000),
    ('88888888-1111-8888-8888-888888888810', '88888888-8888-8888-8888-888888888806', '33333333-3333-3333-3333-333333333303', '44444444-4444-4444-4444-444444444407', 'Relaxed straight-leg trouser', 'VYR-TRS-003-L', 'L', 'Olive', 149000, 1, 149000),
    ('88888888-1111-8888-8888-888888888811', '88888888-8888-8888-8888-888888888807', '33333333-3333-3333-3333-333333333301', '44444444-4444-4444-4444-444444444403', 'Essential boxy tee', 'VYR-TEE-001-L', 'L', 'Chalk', 89000, 1, 89000),
    ('88888888-1111-8888-8888-888888888812', '88888888-8888-8888-8888-888888888808', '33333333-3333-3333-3333-333333333303', '44444444-4444-4444-4444-444444444406', 'Relaxed straight-leg trouser', 'VYR-TRS-003-M', 'M', 'Olive', 149000, 1, 149000),
    ('88888888-1111-8888-8888-888888888813', '88888888-8888-8888-8888-888888888809', '33333333-3333-3333-3333-333333333301', '44444444-4444-4444-4444-444444444402', 'Essential boxy tee', 'VYR-TEE-001-M', 'M', 'Chalk', 89000, 1, 89000),
    ('88888888-1111-8888-8888-888888888814', '88888888-8888-8888-8888-888888888809', '33333333-3333-3333-3333-333333333302', '44444444-4444-4444-4444-444444444404', 'Everyday heavyweight hoodie', 'VYR-HOD-002-M', 'M', 'Charcoal', 189000, 1, 189000),
    ('88888888-1111-8888-8888-888888888815', '88888888-8888-8888-8888-888888888810', '33333333-3333-3333-3333-333333333301', '44444444-4444-4444-4444-444444444403', 'Essential boxy tee', 'VYR-TEE-001-L', 'L', 'Chalk', 89000, 2, 178000),
    ('88888888-1111-8888-8888-888888888816', '88888888-8888-8888-8888-888888888810', '33333333-3333-3333-3333-333333333304', '44444444-4444-4444-4444-444444444408', 'Studio overshirt', 'VYR-SHR-004-M', 'M', 'Stone', 180000, 1, 180000),
    ('88888888-1111-8888-8888-888888888817', '88888888-8888-8888-8888-888888888811', '33333333-3333-3333-3333-333333333302', '44444444-4444-4444-4444-444444444404', 'Everyday heavyweight hoodie', 'VYR-HOD-002-M', 'M', 'Charcoal', 189000, 1, 189000),
    ('88888888-1111-8888-8888-888888888818', '88888888-8888-8888-8888-888888888812', '33333333-3333-3333-3333-333333333301', '44444444-4444-4444-4444-444444444401', 'Essential boxy tee', 'VYR-TEE-001-S', 'S', 'Chalk', 89000, 1, 89000),
    ('88888888-1111-8888-8888-888888888819', '88888888-8888-8888-8888-888888888812', '33333333-3333-3333-3333-333333333303', '44444444-4444-4444-4444-444444444406', 'Relaxed straight-leg trouser', 'VYR-TRS-003-M', 'M', 'Olive', 149000, 1, 149000)
ON CONFLICT (id) DO NOTHING;

INSERT INTO order_addresses (order_id, first_name, last_name, address_line1, city, postal_code, country, phone)
VALUES
    ('88888888-8888-8888-8888-888888888801', 'Nour', 'Ahmed', '24 Road 9, Maadi', 'Cairo', '11728', 'Egypt', '01012345601'),
    ('88888888-8888-8888-8888-888888888802', 'Omar', 'Hassan', '15 Fouad Street, Raml', 'Alexandria', '21519', 'Egypt', '01012345602'),
    ('88888888-8888-8888-8888-888888888803', 'Salma', 'Mostafa', '8 Mohandessin Club St', 'Giza', '12411', 'Egypt', '01012345603'),
    ('88888888-8888-8888-8888-888888888804', 'Youssef', 'Ali', '12 Brazil Street, Zamalek', 'Cairo', '11211', 'Egypt', '01012345604'),
    ('88888888-8888-8888-8888-888888888805', 'Mariam', 'Adel', '45 El Gomhouria St', 'Mansoura', '35511', 'Egypt', '01012345605'),
    ('88888888-8888-8888-8888-888888888806', 'Adam', 'Samir', '90th Street, Fifth Settlement', 'Cairo', '11835', 'Egypt', '01012345606'),
    ('88888888-8888-8888-8888-888888888807', 'Farah', 'Mahmoud', '6 Sheikh Zayed Central Axis', 'Giza', '12588', 'Egypt', '01012345607'),
    ('88888888-8888-8888-8888-888888888808', 'Nour', 'Ahmed', '24 Road 9, Maadi', 'Cairo', '11728', 'Egypt', '01012345601'),
    ('88888888-8888-8888-8888-888888888809', 'Omar', 'Hassan', '15 Fouad Street, Raml', 'Alexandria', '21519', 'Egypt', '01012345602'),
    ('88888888-8888-8888-8888-888888888810', 'Karim', 'Tarek', '11 Korba Square, Heliopolis', 'Cairo', '11341', 'Egypt', '01012345608'),
    ('88888888-8888-8888-8888-888888888811', 'Mariam', 'Adel', '45 El Gomhouria St', 'Mansoura', '35511', 'Egypt', '01012345605'),
    ('88888888-8888-8888-8888-888888888812', 'Youssef', 'Ali', '12 Brazil Street, Zamalek', 'Cairo', '11211', 'Egypt', '01012345604')
ON CONFLICT (order_id) DO NOTHING;

INSERT INTO order_events (id, order_id, event_type, note, created_at)
VALUES
    ('88888888-2222-8888-8888-888888888801', '88888888-8888-8888-8888-888888888801', 'order_placed', 'Order placed via card (paid)', NOW() - INTERVAL '1 day'),
    ('88888888-2222-8888-8888-888888888802', '88888888-8888-8888-8888-888888888802', 'status_updated', 'Order moved to processing', NOW() - INTERVAL '2 days'),
    ('88888888-2222-8888-8888-888888888803', '88888888-8888-8888-8888-888888888803', 'order_placed', 'Order placed via cod (pending)', NOW() - INTERVAL '3 days'),
    ('88888888-2222-8888-8888-888888888804', '88888888-8888-8888-8888-888888888804', 'status_updated', 'Dispatched with Cairo courier', NOW() - INTERVAL '4 days'),
    ('88888888-2222-8888-8888-888888888805', '88888888-8888-8888-8888-888888888805', 'status_updated', 'Delivered to customer', NOW() - INTERVAL '5 days')
ON CONFLICT (id) DO NOTHING;

-- Advance order_number_seq past seeded orders so live checkouts start at VY-2049
SELECT setval('order_number_seq', GREATEST((SELECT last_value FROM order_number_seq), 2048));
