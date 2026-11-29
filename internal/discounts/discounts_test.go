package discounts

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	httpserver "vayro/backend/internal/platform/http"
)

type memoryDiscountRepo struct {
	byCode map[string]Discount
}

func (m *memoryDiscountRepo) List(context.Context) ([]Discount, error) {
	out := make([]Discount, 0, len(m.byCode))
	for _, d := range m.byCode {
		out = append(out, d)
	}
	return out, nil
}

func (m *memoryDiscountRepo) GetByCode(_ context.Context, code string) (Discount, error) {
	d, ok := m.byCode[code]
	if !ok {
		return Discount{}, ErrDiscountNotFound
	}
	return d, nil
}

func (m *memoryDiscountRepo) Create(_ context.Context, input CreateDiscountInput) (Discount, error) {
	if _, exists := m.byCode[input.Code]; exists {
		return Discount{}, ErrDiscountDuplicate
	}
	d := Discount{
		ID:            "disc-1",
		Code:          input.Code,
		DiscountType:  input.DiscountType,
		Value:         input.Value,
		MinOrderMinor: input.MinOrderMinor,
		MaxUses:       input.MaxUses,
		UsedCount:     0,
		Status:        input.Status,
		Label:         FormatLabel(input.DiscountType, input.Value),
	}
	m.byCode[input.Code] = d
	return d, nil
}

func (m *memoryDiscountRepo) UpdateStatus(_ context.Context, id, status string) (Discount, error) {
	for code, d := range m.byCode {
		if d.ID == id {
			d.Status = status
			m.byCode[code] = d
			return d, nil
		}
	}
	return Discount{}, ErrDiscountNotFound
}

func (m *memoryDiscountRepo) tryIncrementUsage(code string) (Discount, error) {
	d, ok := m.byCode[code]
	if !ok || d.Status != "active" || (d.MaxUses != nil && d.UsedCount >= *d.MaxUses) {
		return Discount{}, ErrDiscountExhausted
	}
	d.UsedCount++
	m.byCode[code] = d
	return d, nil
}

func TestEvaluateDiscountsAndLimits(t *testing.T) {
	maxOne := int32(1)

	// 1. Percentage discount above min order
	amt, label, err := Evaluate(Discount{
		Code:          "WELCOME10",
		DiscountType:  "percentage",
		Value:         10,
		MinOrderMinor: 50000,
		Status:        "active",
	}, 189000)
	if err != nil || amt != 18900 || label != "10% off" {
		t.Fatalf("WELCOME10 got amt=%d label=%q err=%v", amt, label, err)
	}

	// 2. Fixed discount below min order rejected
	_, _, err = Evaluate(Discount{
		Code:          "FIRSTORDER",
		DiscountType:  "fixed",
		Value:         10000,
		MinOrderMinor: 80000,
		Status:        "active",
	}, 50000)
	if !errors.Is(err, ErrMinOrderNotMet) {
		t.Fatalf("expected ErrMinOrderNotMet, got %v", err)
	}

	// 3. Paused discount rejected
	_, _, err = Evaluate(Discount{
		Code:         "PAUSED",
		DiscountType: "fixed",
		Value:        10000,
		Status:       "paused",
	}, 100000)
	if !errors.Is(err, ErrDiscountInactive) {
		t.Fatalf("expected ErrDiscountInactive, got %v", err)
	}

	// 4. Exhausted usage limit rejected
	_, _, err = Evaluate(Discount{
		Code:         "LASTONE",
		DiscountType: "percentage",
		Value:        15,
		MaxUses:      &maxOne,
		UsedCount:    1,
		Status:       "active",
	}, 200000)
	if !errors.Is(err, ErrDiscountExhausted) {
		t.Fatalf("expected ErrDiscountExhausted, got %v", err)
	}
}

func TestStorefrontDiscountValidationEndpointAndAtomicUsage(t *testing.T) {
	gin.SetMode(gin.TestMode)
	maxOne := int32(1)
	repo := &memoryDiscountRepo{
		byCode: map[string]Discount{
			"THEWEEKENDEDIT": {
				ID:            "d1",
				Code:          "THEWEEKENDEDIT",
				DiscountType:  "percentage",
				Value:         15,
				MinOrderMinor: 150000,
				MaxUses:       &maxOne,
				UsedCount:     0,
				Status:        "active",
				Label:         "15% off",
			},
		},
	}
	svc := NewService(repo)
	router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), nil)
	RegisterRoutes(router, NewHandler(svc), nil)

	// Valid request succeeds (200)
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/discounts/validate",
		bytes.NewBufferString(`{"code":"theweekendedit","subtotal_minor":200000}`))
	req.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("validate status=%d, want 200; body=%s", w.Code, w.Body.String())
	}
	var res ValidateResult
	if err := json.Unmarshal(w.Body.Bytes(), &res); err != nil {
		t.Fatal(err)
	}
	if res.DiscountMinor != 30000 || res.Code != "THEWEEKENDEDIT" {
		t.Fatalf("unexpected validate result: %+v", res)
	}

	// Atomic increment consumes the last use; second attempt fails
	if _, err := repo.tryIncrementUsage("THEWEEKENDEDIT"); err != nil {
		t.Fatalf("first usage increment failed: %v", err)
	}
	if _, err := repo.tryIncrementUsage("THEWEEKENDEDIT"); !errors.Is(err, ErrDiscountExhausted) {
		t.Fatalf("expected second increment to fail with ErrDiscountExhausted, got %v", err)
	}

	// Subsequent validation returns 409 DISCOUNT_EXHAUSTED
	wEx := httptest.NewRecorder()
	reqEx := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/discounts/validate",
		bytes.NewBufferString(`{"code":"THEWEEKENDEDIT","subtotal_minor":200000}`))
	reqEx.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(wEx, reqEx)
	if wEx.Code != http.StatusConflict {
		t.Fatalf("exhausted validate status=%d, want 409; body=%s", wEx.Code, wEx.Body.String())
	}
}
