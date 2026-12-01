package ledger

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"sort"
	"sync"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"

	httpserver "vayro/backend/internal/platform/http"
)

type memoryOrderRecord struct {
	Snapshot          OrderSnapshot
	FulfillmentStatus string
	PaymentStatus     string
	CreatedAt         time.Time
}

type memoryLedgerRepo struct {
	mu            sync.Mutex
	orders        map[string]memoryOrderRecord
	blocksByOrder map[string]Block
	blocksByIndex map[int64]Block
	latestIndex   int64
}

func newMemoryLedgerRepo() *memoryLedgerRepo {
	return &memoryLedgerRepo{
		orders:        make(map[string]memoryOrderRecord),
		blocksByOrder: make(map[string]Block),
		blocksByIndex: make(map[int64]Block),
	}
}

func (m *memoryLedgerRepo) seedOrder(rec memoryOrderRecord) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.orders[rec.Snapshot.OrderID] = rec
}

func (m *memoryLedgerRepo) AppendOrderBlockTx(_ context.Context, _ pgx.Tx, snapshot OrderSnapshot, secret string) (Block, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.appendLocked(snapshot, secret, time.Now())
}

func (m *memoryLedgerRepo) appendLocked(snapshot OrderSnapshot, secret string, ts time.Time) (Block, error) {
	nextIndex := m.latestIndex + 1
	prevHash := GenesisHash
	if m.latestIndex > 0 {
		prevHash = m.blocksByIndex[m.latestIndex].BlockHash
	}

	recordedAt := NormalizeTimestamp(ts)
	orderHash := ComputeOrderHash(snapshot)
	blockHash := ComputeBlockHash(nextIndex, snapshot.OrderID, orderHash, recordedAt, prevHash)
	hmacSig := SignBlockHash(blockHash, secret)

	b := Block{
		BlockIndex:    nextIndex,
		OrderID:       snapshot.OrderID,
		OrderNumber:   snapshot.OrderNumber,
		OrderHash:     orderHash,
		RecordedAt:    recordedAt,
		PreviousHash:  prevHash,
		BlockHash:     blockHash,
		HMACSignature: hmacSig,
	}
	m.latestIndex = nextIndex
	m.blocksByOrder[b.OrderID] = b
	m.blocksByIndex[b.BlockIndex] = b
	return b, nil
}

func (m *memoryLedgerRepo) BackfillUnrecordedOrders(_ context.Context, secret string) (int, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	var unrecorded []memoryOrderRecord
	for id, rec := range m.orders {
		if _, exists := m.blocksByOrder[id]; !exists {
			unrecorded = append(unrecorded, rec)
		}
	}
	sort.Slice(unrecorded, func(i, j int) bool {
		if !unrecorded[i].CreatedAt.Equal(unrecorded[j].CreatedAt) {
			return unrecorded[i].CreatedAt.Before(unrecorded[j].CreatedAt)
		}
		return unrecorded[i].Snapshot.OrderID < unrecorded[j].Snapshot.OrderID
	})
	for _, rec := range unrecorded {
		if _, err := m.appendLocked(rec.Snapshot, secret, rec.CreatedAt); err != nil {
			return 0, err
		}
	}
	return len(unrecorded), nil
}

func (m *memoryLedgerRepo) GetOrderSnapshotByID(_ context.Context, orderID string) (OrderSnapshot, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	rec, ok := m.orders[orderID]
	if !ok {
		return OrderSnapshot{}, ErrOrderNotFound
	}
	return rec.Snapshot, nil
}

func (m *memoryLedgerRepo) GetBlockByOrderID(_ context.Context, orderID string) (Block, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	b, ok := m.blocksByOrder[orderID]
	if !ok {
		return Block{}, ErrBlockNotFound
	}
	return b, nil
}

func (m *memoryLedgerRepo) GetBlockByIndex(_ context.Context, blockIndex int64) (Block, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	b, ok := m.blocksByIndex[blockIndex]
	if !ok {
		return Block{}, ErrBlockNotFound
	}
	return b, nil
}

func (m *memoryLedgerRepo) ListAllBlocksOrdered(_ context.Context) ([]Block, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	blocks := make([]Block, 0, len(m.blocksByIndex))
	for _, b := range m.blocksByIndex {
		blocks = append(blocks, b)
	}
	sort.Slice(blocks, func(i, j int) bool {
		return blocks[i].BlockIndex < blocks[j].BlockIndex
	})
	return blocks, nil
}

func (m *memoryLedgerRepo) ListOrderSnapshotsByIDs(_ context.Context, orderIDs []string) (map[string]OrderSnapshot, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	res := make(map[string]OrderSnapshot, len(orderIDs))
	for _, id := range orderIDs {
		if rec, ok := m.orders[id]; ok {
			res[id] = rec.Snapshot
		}
	}
	return res, nil
}

type noopStaffAuth struct{}

func (noopStaffAuth) RequireStaff(string) gin.HandlerFunc {
	return func(c *gin.Context) { c.Next() }
}

func sampleOrder(idx int) OrderSnapshot {
	return OrderSnapshot{
		OrderID:       fmt.Sprintf("00000000-0000-0000-0000-%012d", idx),
		OrderNumber:   fmt.Sprintf("VY-%d", 2040+idx),
		Email:         fmt.Sprintf("customer%d@example.com", idx),
		Currency:      "EGP",
		SubtotalMinor: 189000,
		DiscountMinor: 10000,
		ShippingMinor: 6500,
		TotalMinor:    185500,
		PaymentMethod: "cod",
		Items: []OrderSnapshotItem{
			{
				VariantID:      "var-b",
				SKU:            "VYR-HOD-M",
				Quantity:       1,
				UnitPriceMinor: 100000,
				LineTotalMinor: 100000,
			},
			{
				VariantID:      "var-a",
				SKU:            "VYR-TEE-M",
				Quantity:       1,
				UnitPriceMinor: 89000,
				LineTotalMinor: 89000,
			},
		},
	}
}

func TestOrderLedgerSealAndVerify(t *testing.T) {
	gin.SetMode(gin.TestMode)
	ctx := context.Background()
	repo := newMemoryLedgerRepo()
	svc := NewService(repo, "super-secret-signing-key")
	handler := NewHandler(svc)

	router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), nil)
	RegisterRoutes(router, handler, noopStaffAuth{})

	// Seed 2 orders and seal them via AppendOrderBlockTx
	o1 := sampleOrder(1)
	o2 := sampleOrder(2)
	repo.seedOrder(memoryOrderRecord{Snapshot: o1, FulfillmentStatus: "unfulfilled", PaymentStatus: "pending", CreatedAt: time.Now().Add(-2 * time.Hour)})
	repo.seedOrder(memoryOrderRecord{Snapshot: o2, FulfillmentStatus: "unfulfilled", PaymentStatus: "paid", CreatedAt: time.Now().Add(-1 * time.Hour)})

	b1, err := svc.AppendOrderBlockTx(ctx, nil, o1)
	if err != nil {
		t.Fatalf("seal order 1 failed: %v", err)
	}
	if b1.BlockIndex != 1 || b1.PreviousHash != GenesisHash {
		t.Fatalf("unexpected genesis block: %+v", b1)
	}

	// Reversing item order on live snapshot must still produce identical order_hash (canonical sorting).
	o2Reversed := o2
	o2Reversed.Items = []OrderSnapshotItem{o2.Items[1], o2.Items[0]}
	b2, err := svc.AppendOrderBlockTx(ctx, nil, o2Reversed)
	if err != nil {
		t.Fatalf("seal order 2 failed: %v", err)
	}
	if b2.BlockIndex != 2 || b2.PreviousHash != b1.BlockHash {
		t.Fatalf("expected block 2 chained to block 1, got %+v", b2)
	}

	// Backfill a 3rd historical order
	o3 := sampleOrder(3)
	repo.seedOrder(memoryOrderRecord{Snapshot: o3, FulfillmentStatus: "delivered", PaymentStatus: "paid", CreatedAt: time.Now()})
	sealed, err := svc.BackfillUnrecordedOrders(ctx)
	if err != nil || sealed != 1 {
		t.Fatalf("expected 1 backfilled block, got sealed=%d err=%v", sealed, err)
	}

	// Verify single order via HTTP endpoint
	wOrder := httptest.NewRecorder()
	reqOrder := httptest.NewRequest(http.MethodGet, "/api/v1/admin/orders/"+o2.OrderID+"/verify", nil)
	router.ServeHTTP(wOrder, reqOrder)
	if wOrder.Code != http.StatusOK {
		t.Fatalf("verify order HTTP status=%d, want 200; body=%s", wOrder.Code, wOrder.Body.String())
	}
	var orderRes OrderVerificationResult
	if err := json.Unmarshal(wOrder.Body.Bytes(), &orderRes); err != nil {
		t.Fatal(err)
	}
	if !orderRes.Verified || orderRes.Status != StatusVerified || !orderRes.HMACValid || !orderRes.ChainLinkValid {
		t.Fatalf("expected VERIFIED result, got %+v", orderRes)
	}

	// Verify entire chain via HTTP endpoint
	wChain := httptest.NewRecorder()
	reqChain := httptest.NewRequest(http.MethodGet, "/api/v1/admin/ledger/verify", nil)
	router.ServeHTTP(wChain, reqChain)
	if wChain.Code != http.StatusOK {
		t.Fatalf("verify chain HTTP status=%d, want 200; body=%s", wChain.Code, wChain.Body.String())
	}
	var chainRes ChainVerificationResult
	if err := json.Unmarshal(wChain.Body.Bytes(), &chainRes); err != nil {
		t.Fatal(err)
	}
	if !chainRes.Valid || chainRes.TotalBlocks != 3 || chainRes.VerifiedBlocks != 3 || len(chainRes.TamperedBlocks) != 0 {
		t.Fatalf("expected valid 3-block chain, got %+v", chainRes)
	}
}

func TestOrderLedgerAllowsLegitimateStatusUpdate(t *testing.T) {
	ctx := context.Background()
	repo := newMemoryLedgerRepo()
	svc := NewService(repo, "super-secret-signing-key")

	o1 := sampleOrder(1)
	repo.seedOrder(memoryOrderRecord{
		Snapshot:          o1,
		FulfillmentStatus: "unfulfilled",
		PaymentStatus:     "pending",
		CreatedAt:         time.Now(),
	})
	if _, err := svc.AppendOrderBlockTx(ctx, nil, o1); err != nil {
		t.Fatalf("append block failed: %v", err)
	}

	// Simulate legitimate staff admin updates to fulfillment_status and payment_status.
	repo.mu.Lock()
	rec := repo.orders[o1.OrderID]
	rec.FulfillmentStatus = "delivered"
	rec.PaymentStatus = "paid"
	repo.orders[o1.OrderID] = rec
	repo.mu.Unlock()

	res, err := svc.VerifyOrder(ctx, o1.OrderID)
	if err != nil {
		t.Fatalf("VerifyOrder failed: %v", err)
	}
	if !res.Verified || res.Status != StatusVerified {
		t.Fatalf("legitimate status update must keep order VERIFIED, got %+v", res)
	}
}

func TestOrderLedgerDetectsOrderTampering(t *testing.T) {
	ctx := context.Background()
	repo := newMemoryLedgerRepo()
	svc := NewService(repo, "super-secret-signing-key")

	o1 := sampleOrder(1)
	repo.seedOrder(memoryOrderRecord{Snapshot: o1, CreatedAt: time.Now()})
	if _, err := svc.AppendOrderBlockTx(ctx, nil, o1); err != nil {
		t.Fatalf("append block failed: %v", err)
	}

	// Simulate direct SQL attack: UPDATE orders SET total_minor = 100 WHERE id = $1
	repo.mu.Lock()
	rec := repo.orders[o1.OrderID]
	rec.Snapshot.TotalMinor = 100
	repo.orders[o1.OrderID] = rec
	repo.mu.Unlock()

	res, err := svc.VerifyOrder(ctx, o1.OrderID)
	if err != nil {
		t.Fatalf("VerifyOrder returned error: %v", err)
	}
	if res.Verified || res.Status != StatusOrderDataTampered {
		t.Fatalf("expected ORDER_DATA_TAMPERED, got %+v", res)
	}
	if res.OrderHash == res.ExpectedOrderHash {
		t.Fatalf("expected stored order_hash != recomputed expected_order_hash")
	}

	chainRes, err := svc.VerifyChain(ctx)
	if err != nil {
		t.Fatalf("VerifyChain returned error: %v", err)
	}
	if chainRes.Valid || len(chainRes.TamperedBlocks) != 1 || chainRes.TamperedBlocks[0].Status != StatusOrderDataTampered {
		t.Fatalf("expected chain audit to detect ORDER_DATA_TAMPERED, got %+v", chainRes)
	}
}

func TestOrderLedgerDetectsRogueDBARehashing(t *testing.T) {
	ctx := context.Background()
	repo := newMemoryLedgerRepo()
	svc := NewService(repo, "super-secret-signing-key")

	o1 := sampleOrder(1)
	o2 := sampleOrder(2)
	repo.seedOrder(memoryOrderRecord{Snapshot: o1, CreatedAt: time.Now().Add(-time.Minute)})
	repo.seedOrder(memoryOrderRecord{Snapshot: o2, CreatedAt: time.Now()})

	b1, err := svc.AppendOrderBlockTx(ctx, nil, o1)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := svc.AppendOrderBlockTx(ctx, nil, o2); err != nil {
		t.Fatal(err)
	}

	// Rogue DBA modifies orders.total_minor AND recomputes SHA-256 order_hash & block_hash in SQL,
	// but does NOT have LEDGER_SIGNING_SECRET to forge hmac_signature.
	repo.mu.Lock()
	rec := repo.orders[o1.OrderID]
	rec.Snapshot.TotalMinor = 100
	repo.orders[o1.OrderID] = rec

	forgedOrderHash := ComputeOrderHash(rec.Snapshot)
	forgedBlockHash := ComputeBlockHash(b1.BlockIndex, b1.OrderID, forgedOrderHash, b1.RecordedAt, b1.PreviousHash)
	b1.OrderHash = forgedOrderHash
	b1.BlockHash = forgedBlockHash
	// Keep old hmac_signature (or write a forged signature with a guessed secret)
	b1.HMACSignature = SignBlockHash(forgedBlockHash, "wrong-guessed-secret")
	repo.blocksByOrder[b1.OrderID] = b1
	repo.blocksByIndex[b1.BlockIndex] = b1
	repo.mu.Unlock()

	res, err := svc.VerifyOrder(ctx, o1.OrderID)
	if err != nil {
		t.Fatalf("VerifyOrder failed: %v", err)
	}
	if res.Verified || res.Status != StatusHMACSignatureInvalid || res.HMACValid {
		t.Fatalf("expected HMAC_SIGNATURE_INVALID for rogue DBA re-hashing, got %+v", res)
	}

	// Full chain audit must detect BOTH block #1 (HMAC_SIGNATURE_INVALID) and block #2 (CHAIN_LINK_BROKEN).
	chainRes, err := svc.VerifyChain(ctx)
	if err != nil {
		t.Fatalf("VerifyChain failed: %v", err)
	}
	if chainRes.Valid || len(chainRes.TamperedBlocks) != 2 {
		t.Fatalf("expected 2 compromised blocks (forged block + broken downstream link), got %+v", chainRes)
	}
	if chainRes.TamperedBlocks[0].Status != StatusHMACSignatureInvalid || chainRes.TamperedBlocks[1].Status != StatusChainLinkBroken {
		t.Fatalf("unexpected tampered statuses: %+v", chainRes.TamperedBlocks)
	}
}

func TestOrderLedgerConcurrentLinearChaining(t *testing.T) {
	ctx := context.Background()
	repo := newMemoryLedgerRepo()
	svc := NewService(repo, "concurrent-test-secret")

	const workers = 10
	var wg sync.WaitGroup
	errs := make(chan error, workers)

	for i := 1; i <= workers; i++ {
		o := sampleOrder(i)
		repo.seedOrder(memoryOrderRecord{Snapshot: o, CreatedAt: time.Now()})
		wg.Add(1)
		go func(snap OrderSnapshot) {
			defer wg.Done()
			if _, err := svc.AppendOrderBlockTx(ctx, nil, snap); err != nil {
				errs <- err
			}
		}(o)
	}
	wg.Wait()
	close(errs)

	for err := range errs {
		t.Fatalf("concurrent ledger append failed: %v", err)
	}

	chainRes, err := svc.VerifyChain(ctx)
	if err != nil {
		t.Fatalf("VerifyChain failed: %v", err)
	}
	if !chainRes.Valid || chainRes.TotalBlocks != workers || chainRes.VerifiedBlocks != workers {
		t.Fatalf("expected valid linear %d-block chain with zero forks, got %+v", workers, chainRes)
	}
}
