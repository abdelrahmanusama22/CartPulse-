package checkout

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"

	"github.com/gin-gonic/gin"

	"vayro/backend/internal/discounts"
	"vayro/backend/internal/orders"
	httpserver "vayro/backend/internal/platform/http"
)

type memoryCheckoutRepo struct {
	mu          sync.Mutex
	stock       map[string]int32
	cartQty     map[string]int32
	unitPrice   int64
	seq         int64
	byIdemKey   map[string]orders.OrderDetail
	deductCalls int
}

func newMemoryCheckoutRepo(initialStock, cartQty int32, unitPrice int64) *memoryCheckoutRepo {
	return &memoryCheckoutRepo{
		stock:     map[string]int32{"var-1": initialStock},
		cartQty:   map[string]int32{"var-1": cartQty},
		unitPrice: unitPrice,
		seq:       1000,
		byIdemKey: make(map[string]orders.OrderDetail),
	}
}

func (m *memoryCheckoutRepo) PlaceOrder(_ context.Context, input PlaceOrderInput) (orders.OrderDetail, bool, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	if input.IdempotencyKey != "" {
		if existing, ok := m.byIdemKey[input.IdempotencyKey]; ok {
			return existing, true, nil
		}
	}

	qty := m.cartQty["var-1"]
	if qty <= 0 {
		return orders.OrderDetail{}, false, ErrEmptyCart
	}

	avail := m.stock["var-1"]
	if avail < qty {
		return orders.OrderDetail{}, false, &StockConflictError{
			ProductName: "Essential boxy tee",
			SKU:         "VYR-TEE-M",
			Available:   avail,
			Requested:   qty,
		}
	}

	// Atomic deduction
	m.stock["var-1"] -= qty
	m.deductCalls++
	m.seq++

	subtotal := m.unitPrice * int64(qty)
	discountMinor := int64(0)
	if input.DiscountCode != "" {
		if input.DiscountCode == "WELCOME10" {
			amt, _, err := discounts.Evaluate(discounts.Discount{
				Code:          "WELCOME10",
				DiscountType:  "percentage",
				Value:         10,
				MinOrderMinor: 50000,
				Status:        "active",
			}, subtotal)
			if err != nil {
				m.stock["var-1"] += qty
				return orders.OrderDetail{}, false, err
			}
			discountMinor = amt
		} else {
			m.stock["var-1"] += qty
			return orders.OrderDetail{}, false, discounts.ErrDiscountNotFound
		}
	}
	pricing := FinalizePricing(subtotal, discountMinor, input.DiscountCode)

	payStatus := "pending"
	if input.PaymentMethod == "card" {
		payStatus = "paid"
	}

	detail := orders.OrderDetail{
		OrderSummary: orders.OrderSummary{
			ID:                fmt.Sprintf("order-%d", m.seq),
			OrderNumber:       fmt.Sprintf("VY-%d", m.seq),
			CustomerEmail:     input.Email,
			CustomerName:      input.FirstName + " " + input.LastName,
			CustomerPhone:     input.Phone,
			PaymentMethod:     input.PaymentMethod,
			PaymentStatus:     payStatus,
			FulfillmentStatus: "unfulfilled",
			SubtotalMinor:     pricing.SubtotalMinor,
			ShippingMinor:     pricing.ShippingMinor,
			DiscountMinor:     pricing.DiscountMinor,
			TotalMinor:        pricing.TotalMinor,
		},
	}
	if input.IdempotencyKey != "" {
		m.byIdemKey[input.IdempotencyKey] = detail
	}
	return detail, false, nil
}

func TestFinalizePricingAndShippingThreshold(t *testing.T) {
	// Below threshold, no discount -> EGP 80 shipping
	p := FinalizePricing(89000, 0, "")
	if p.ShippingMinor != 8000 || p.TotalMinor != 97000 {
		t.Fatalf("unexpected below-threshold pricing: %+v", p)
	}

	// 10% discount on 278000 -> 27800 discount, net 250200 >= 200000 -> free shipping
	p = FinalizePricing(278000, 27800, "WELCOME10")
	if p.DiscountMinor != 27800 || p.ShippingMinor != 0 || p.TotalMinor != 250200 {
		t.Fatalf("unexpected discounted pricing: %+v", p)
	}
}

func TestAtomicCheckoutStockDeductionIdempotencyAndConflict(t *testing.T) {
	gin.SetMode(gin.TestMode)
	repo := newMemoryCheckoutRepo(2, 2, 89000)
	svc := NewService(repo)
	router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), nil)
	RegisterRoutes(router, NewHandler(svc, nil))

	validBody := `{
		"email": "nour@example.com",
		"first_name": "Nour",
		"last_name": "Ahmed",
		"address_line1": "24 Sample Street, Maadi",
		"city": "Cairo",
		"postal_code": "11728",
		"phone": "01000000000",
		"payment_method": "cod"
	}`

	// 1. First checkout succeeds (201) and deducts 2 units -> 0 left
	w1 := httptest.NewRecorder()
	req1 := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/checkouts", bytes.NewBufferString(validBody))
	req1.Header.Set("Content-Type", "application/json")
	req1.Header.Set("Idempotency-Key", "idem-key-1")
	router.ServeHTTP(w1, req1)

	if w1.Code != http.StatusCreated {
		t.Fatalf("first checkout status=%d, want 201; body=%s", w1.Code, w1.Body.String())
	}
	var order1 orders.OrderDetail
	if err := json.Unmarshal(w1.Body.Bytes(), &order1); err != nil {
		t.Fatal(err)
	}
	if order1.OrderNumber != "VY-1001" || repo.stock["var-1"] != 0 {
		t.Fatalf("unexpected order=%+v remainingStock=%d", order1, repo.stock["var-1"])
	}

	// 2. Retry with SAME Idempotency-Key returns existing order (200) without re-deducting stock
	wReplay := httptest.NewRecorder()
	reqReplay := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/checkouts", bytes.NewBufferString(validBody))
	reqReplay.Header.Set("Content-Type", "application/json")
	reqReplay.Header.Set("Idempotency-Key", "idem-key-1")
	router.ServeHTTP(wReplay, reqReplay)

	if wReplay.Code != http.StatusOK {
		t.Fatalf("idempotent replay status=%d, want 200; body=%s", wReplay.Code, wReplay.Body.String())
	}
	if repo.deductCalls != 1 {
		t.Fatalf("expected exactly 1 stock deduction, got %d", repo.deductCalls)
	}

	// 3. New checkout with DIFFERENT Idempotency-Key when stock is 0 returns 409 INSUFFICIENT_STOCK
	wConflict := httptest.NewRecorder()
	reqConflict := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/checkouts", bytes.NewBufferString(validBody))
	reqConflict.Header.Set("Content-Type", "application/json")
	reqConflict.Header.Set("Idempotency-Key", "idem-key-2")
	router.ServeHTTP(wConflict, reqConflict)

	if wConflict.Code != http.StatusConflict {
		t.Fatalf("insufficient stock status=%d, want 409; body=%s", wConflict.Code, wConflict.Body.String())
	}
	var errResp httpserver.ErrorResponse
	if err := json.Unmarshal(wConflict.Body.Bytes(), &errResp); err != nil {
		t.Fatal(err)
	}
	if errResp.Error.Code != "INSUFFICIENT_STOCK" {
		t.Fatalf("expected INSUFFICIENT_STOCK error code, got %+v", errResp)
	}
}

func TestConcurrentLastUnitCheckout(t *testing.T) {
	gin.SetMode(gin.TestMode)
	// Strictly 1 unit left in stock; 10 concurrent buyers each attempt to buy 1 unit.
	repo := newMemoryCheckoutRepo(1, 1, 89000)
	svc := NewService(repo)
	router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), nil)
	RegisterRoutes(router, NewHandler(svc, nil))

	const buyers = 10
	var wg sync.WaitGroup
	start := make(chan struct{})
	codes := make(chan int, buyers)

	for i := 0; i < buyers; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			<-start
			body := fmt.Sprintf(`{
				"email": "buyer%d@example.com",
				"first_name": "Buyer",
				"last_name": "%d",
				"address_line1": "24 Sample Street, Maadi",
				"city": "Cairo",
				"phone": "010000000%02d",
				"payment_method": "cod"
			}`, idx, idx, idx)
			w := httptest.NewRecorder()
			req := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/checkouts", bytes.NewBufferString(body))
			req.Header.Set("Content-Type", "application/json")
			req.Header.Set("Idempotency-Key", fmt.Sprintf("concurrent-buyer-%d", idx))
			router.ServeHTTP(w, req)
			codes <- w.Code
		}(i)
	}

	close(start)
	wg.Wait()
	close(codes)

	created := 0
	conflicts := 0
	for code := range codes {
		switch code {
		case http.StatusCreated:
			created++
		case http.StatusConflict:
			conflicts++
		default:
			t.Errorf("unexpected status code in concurrent checkout: %d", code)
		}
	}

	if created != 1 || conflicts != buyers-1 {
		t.Fatalf("concurrent last-unit race: created=%d conflicts=%d, want created=1 conflicts=%d", created, conflicts, buyers-1)
	}
	if repo.stock["var-1"] != 0 {
		t.Fatalf("expected final stock 0 (never negative), got %d", repo.stock["var-1"])
	}
}
