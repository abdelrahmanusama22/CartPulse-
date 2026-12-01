package ledger

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"vayro/backend/internal/platform/database"
)

type Repository interface {
	AppendOrderBlockTx(ctx context.Context, tx pgx.Tx, snapshot OrderSnapshot, secret string) (Block, error)
	BackfillUnrecordedOrders(ctx context.Context, secret string) (int, error)
	GetOrderSnapshotByID(ctx context.Context, orderID string) (OrderSnapshot, error)
	GetBlockByOrderID(ctx context.Context, orderID string) (Block, error)
	GetBlockByIndex(ctx context.Context, blockIndex int64) (Block, error)
	ListAllBlocksOrdered(ctx context.Context) ([]Block, error)
	ListOrderSnapshotsByIDs(ctx context.Context, orderIDs []string) (map[string]OrderSnapshot, error)
}

type PostgresRepository struct {
	pool *pgxpool.Pool
}

func NewRepository(pool *pgxpool.Pool) Repository {
	return &PostgresRepository{pool: pool}
}

// AppendOrderBlockTx seals an order into the hash-chained ledger inside the caller's existing transaction.
func (r *PostgresRepository) AppendOrderBlockTx(
	ctx context.Context,
	tx pgx.Tx,
	snapshot OrderSnapshot,
	secret string,
) (Block, error) {
	return appendOrderBlockTx(ctx, tx, snapshot, secret, time.Now())
}

func appendOrderBlockTx(
	ctx context.Context,
	tx pgx.Tx,
	snapshot OrderSnapshot,
	secret string,
	now time.Time,
) (Block, error) {
	// Transaction-scoped advisory lock guarantees strictly linear block numbering with zero forks.
	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock($1)`, AdvisoryLockKey); err != nil {
		return Block{}, err
	}

	var nextIndex int64 = 1
	previousHash := GenesisHash

	var lastIndex int64
	var lastHash string
	err := tx.QueryRow(
		ctx,
		`SELECT block_index, block_hash FROM order_ledger_blocks ORDER BY block_index DESC LIMIT 1`,
	).Scan(&lastIndex, &lastHash)
	if err == nil {
		nextIndex = lastIndex + 1
		previousHash = lastHash
	} else if !errors.Is(err, pgx.ErrNoRows) {
		return Block{}, err
	}

	var orderUUID pgtype.UUID
	if err := orderUUID.Scan(strings.TrimSpace(snapshot.OrderID)); err != nil {
		return Block{}, ErrOrderNotFound
	}

	recordedAt := NormalizeTimestamp(now)
	orderHash := ComputeOrderHash(snapshot)
	blockHash := ComputeBlockHash(nextIndex, snapshot.OrderID, orderHash, recordedAt, previousHash)
	hmacSig := SignBlockHash(blockHash, secret)

	var inserted Block
	var dbOrderID pgtype.UUID
	var dbRecordedAt pgtype.Timestamptz

	err = tx.QueryRow(
		ctx,
		`INSERT INTO order_ledger_blocks (
			block_index, order_id, order_number, order_hash,
			recorded_at, previous_hash, block_hash, hmac_signature
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING block_index, order_id, order_number, order_hash,
			recorded_at, previous_hash, block_hash, hmac_signature`,
		nextIndex,
		orderUUID,
		snapshot.OrderNumber,
		orderHash,
		pgtype.Timestamptz{Time: recordedAt, Valid: true},
		previousHash,
		blockHash,
		hmacSig,
	).Scan(
		&inserted.BlockIndex,
		&dbOrderID,
		&inserted.OrderNumber,
		&inserted.OrderHash,
		&dbRecordedAt,
		&inserted.PreviousHash,
		&inserted.BlockHash,
		&inserted.HMACSignature,
	)
	if err != nil {
		return Block{}, err
	}

	inserted.OrderID = dbOrderID.String()
	inserted.RecordedAt = NormalizeTimestamp(dbRecordedAt.Time)
	return inserted, nil
}

// BackfillUnrecordedOrders idempotently seals any historical/seeded orders missing from the ledger.
func (r *PostgresRepository) BackfillUnrecordedOrders(ctx context.Context, secret string) (int, error) {
	if r.pool == nil {
		return 0, nil
	}

	var sealed int
	err := database.WithTx(ctx, r.pool, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock($1)`, AdvisoryLockKey); err != nil {
			return err
		}

		rows, err := tx.Query(ctx, `
			SELECT o.id, o.order_number, o.customer_email,
			       o.subtotal_minor, o.discount_minor, o.shipping_minor, o.total_minor,
			       o.payment_method, o.created_at
			FROM orders o
			LEFT JOIN order_ledger_blocks b ON b.order_id = o.id
			WHERE b.order_id IS NULL
			ORDER BY o.created_at ASC, o.id ASC
		`)
		if err != nil {
			return err
		}

		type pendingOrder struct {
			snapshot  OrderSnapshot
			createdAt time.Time
		}
		var pending []pendingOrder

		for rows.Next() {
			var oid pgtype.UUID
			var createdAt pgtype.Timestamptz
			var snap OrderSnapshot
			snap.Currency = DefaultCurrency
			if err := rows.Scan(
				&oid,
				&snap.OrderNumber,
				&snap.Email,
				&snap.SubtotalMinor,
				&snap.DiscountMinor,
				&snap.ShippingMinor,
				&snap.TotalMinor,
				&snap.PaymentMethod,
				&createdAt,
			); err != nil {
				rows.Close()
				return err
			}
			snap.OrderID = oid.String()
			pending = append(pending, pendingOrder{
				snapshot:  snap,
				createdAt: createdAt.Time,
			})
		}
		if err := rows.Err(); err != nil {
			rows.Close()
			return err
		}
		rows.Close()

		for i := range pending {
			items, err := listOrderItemsTx(ctx, tx, pending[i].snapshot.OrderID)
			if err != nil {
				return err
			}
			pending[i].snapshot.Items = items
			ts := pending[i].createdAt
			if ts.IsZero() {
				ts = time.Now()
			}
			if _, err := appendOrderBlockTx(ctx, tx, pending[i].snapshot, secret, ts); err != nil {
				return err
			}
			sealed++
		}
		return nil
	})
	return sealed, err
}

func (r *PostgresRepository) GetOrderSnapshotByID(ctx context.Context, orderID string) (OrderSnapshot, error) {
	var oid pgtype.UUID
	if err := oid.Scan(strings.TrimSpace(orderID)); err != nil {
		return OrderSnapshot{}, ErrOrderNotFound
	}

	var snap OrderSnapshot
	var dbID pgtype.UUID
	snap.Currency = DefaultCurrency

	err := r.pool.QueryRow(ctx, `
		SELECT id, order_number, customer_email,
		       subtotal_minor, discount_minor, shipping_minor, total_minor,
		       payment_method
		FROM orders
		WHERE id = $1
	`, oid).Scan(
		&dbID,
		&snap.OrderNumber,
		&snap.Email,
		&snap.SubtotalMinor,
		&snap.DiscountMinor,
		&snap.ShippingMinor,
		&snap.TotalMinor,
		&snap.PaymentMethod,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return OrderSnapshot{}, ErrOrderNotFound
	}
	if err != nil {
		return OrderSnapshot{}, err
	}
	snap.OrderID = dbID.String()

	items, err := listOrderItemsQuerier(ctx, r.pool, oid)
	if err != nil {
		return OrderSnapshot{}, err
	}
	snap.Items = items
	return snap, nil
}

func (r *PostgresRepository) GetBlockByOrderID(ctx context.Context, orderID string) (Block, error) {
	var oid pgtype.UUID
	if err := oid.Scan(strings.TrimSpace(orderID)); err != nil {
		return Block{}, ErrBlockNotFound
	}

	var b Block
	var dbOrderID pgtype.UUID
	var dbRecordedAt pgtype.Timestamptz

	err := r.pool.QueryRow(ctx, `
		SELECT block_index, order_id, order_number, order_hash,
		       recorded_at, previous_hash, block_hash, hmac_signature
		FROM order_ledger_blocks
		WHERE order_id = $1
	`, oid).Scan(
		&b.BlockIndex,
		&dbOrderID,
		&b.OrderNumber,
		&b.OrderHash,
		&dbRecordedAt,
		&b.PreviousHash,
		&b.BlockHash,
		&b.HMACSignature,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Block{}, ErrBlockNotFound
	}
	if err != nil {
		return Block{}, err
	}
	b.OrderID = dbOrderID.String()
	b.RecordedAt = NormalizeTimestamp(dbRecordedAt.Time)
	return b, nil
}

func (r *PostgresRepository) GetBlockByIndex(ctx context.Context, blockIndex int64) (Block, error) {
	var b Block
	var dbOrderID pgtype.UUID
	var dbRecordedAt pgtype.Timestamptz

	err := r.pool.QueryRow(ctx, `
		SELECT block_index, order_id, order_number, order_hash,
		       recorded_at, previous_hash, block_hash, hmac_signature
		FROM order_ledger_blocks
		WHERE block_index = $1
	`, blockIndex).Scan(
		&b.BlockIndex,
		&dbOrderID,
		&b.OrderNumber,
		&b.OrderHash,
		&dbRecordedAt,
		&b.PreviousHash,
		&b.BlockHash,
		&b.HMACSignature,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Block{}, ErrBlockNotFound
	}
	if err != nil {
		return Block{}, err
	}
	b.OrderID = dbOrderID.String()
	b.RecordedAt = NormalizeTimestamp(dbRecordedAt.Time)
	return b, nil
}

func (r *PostgresRepository) ListAllBlocksOrdered(ctx context.Context) ([]Block, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT block_index, order_id, order_number, order_hash,
		       recorded_at, previous_hash, block_hash, hmac_signature
		FROM order_ledger_blocks
		ORDER BY block_index ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	blocks := make([]Block, 0)
	for rows.Next() {
		var b Block
		var dbOrderID pgtype.UUID
		var dbRecordedAt pgtype.Timestamptz
		if err := rows.Scan(
			&b.BlockIndex,
			&dbOrderID,
			&b.OrderNumber,
			&b.OrderHash,
			&dbRecordedAt,
			&b.PreviousHash,
			&b.BlockHash,
			&b.HMACSignature,
		); err != nil {
			return nil, err
		}
		b.OrderID = dbOrderID.String()
		b.RecordedAt = NormalizeTimestamp(dbRecordedAt.Time)
		blocks = append(blocks, b)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return blocks, nil
}

func (r *PostgresRepository) ListOrderSnapshotsByIDs(ctx context.Context, orderIDs []string) (map[string]OrderSnapshot, error) {
	result := make(map[string]OrderSnapshot, len(orderIDs))
	if len(orderIDs) == 0 {
		return result, nil
	}

	uuids := make([]pgtype.UUID, 0, len(orderIDs))
	for _, raw := range orderIDs {
		var uid pgtype.UUID
		if err := uid.Scan(strings.TrimSpace(raw)); err == nil {
			uuids = append(uuids, uid)
		}
	}
	if len(uuids) == 0 {
		return result, nil
	}

	rows, err := r.pool.Query(ctx, `
		SELECT id, order_number, customer_email,
		       subtotal_minor, discount_minor, shipping_minor, total_minor,
		       payment_method
		FROM orders
		WHERE id = ANY($1)
	`, uuids)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var oid pgtype.UUID
		var snap OrderSnapshot
		snap.Currency = DefaultCurrency
		snap.Items = []OrderSnapshotItem{}
		if err := rows.Scan(
			&oid,
			&snap.OrderNumber,
			&snap.Email,
			&snap.SubtotalMinor,
			&snap.DiscountMinor,
			&snap.ShippingMinor,
			&snap.TotalMinor,
			&snap.PaymentMethod,
		); err != nil {
			rows.Close()
			return nil, err
		}
		snap.OrderID = oid.String()
		result[snap.OrderID] = snap
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return nil, err
	}
	rows.Close()

	itemRows, err := r.pool.Query(ctx, `
		SELECT order_id, variant_id, sku, quantity, unit_price_minor, line_total_minor
		FROM order_items
		WHERE order_id = ANY($1)
		ORDER BY order_id ASC, variant_id ASC, id ASC
	`, uuids)
	if err != nil {
		return nil, err
	}
	defer itemRows.Close()

	for itemRows.Next() {
		var oid pgtype.UUID
		var vid pgtype.UUID
		var item OrderSnapshotItem
		if err := itemRows.Scan(
			&oid,
			&vid,
			&item.SKU,
			&item.Quantity,
			&item.UnitPriceMinor,
			&item.LineTotalMinor,
		); err != nil {
			return nil, err
		}
		item.VariantID = vid.String()
		key := oid.String()
		if snap, ok := result[key]; ok {
			snap.Items = append(snap.Items, item)
			result[key] = snap
		}
	}
	if err := itemRows.Err(); err != nil {
		return nil, err
	}

	return result, nil
}

type rowQuerier interface {
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
}

func listOrderItemsTx(ctx context.Context, tx pgx.Tx, orderID string) ([]OrderSnapshotItem, error) {
	var oid pgtype.UUID
	if err := oid.Scan(strings.TrimSpace(orderID)); err != nil {
		return nil, ErrOrderNotFound
	}
	return listOrderItemsQuerier(ctx, tx, oid)
}

func listOrderItemsQuerier(ctx context.Context, q rowQuerier, oid pgtype.UUID) ([]OrderSnapshotItem, error) {
	rows, err := q.Query(ctx, `
		SELECT variant_id, sku, quantity, unit_price_minor, line_total_minor
		FROM order_items
		WHERE order_id = $1
		ORDER BY variant_id ASC, id ASC
	`, oid)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]OrderSnapshotItem, 0)
	for rows.Next() {
		var vid pgtype.UUID
		var item OrderSnapshotItem
		if err := rows.Scan(
			&vid,
			&item.SKU,
			&item.Quantity,
			&item.UnitPriceMinor,
			&item.LineTotalMinor,
		); err != nil {
			return nil, err
		}
		item.VariantID = vid.String()
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}
