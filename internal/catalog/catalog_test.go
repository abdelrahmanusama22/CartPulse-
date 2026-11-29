package catalog

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"reflect"
	"testing"

	"github.com/gin-gonic/gin"

	httpserver "vayro/backend/internal/platform/http"
)

type stubCatalogRepo struct {
	productsBySlug map[string]Product
	createdInput   *CreateAdminProductInput
}

func (s *stubCatalogRepo) ListProducts(context.Context) ([]Product, error) { return nil, nil }
func (s *stubCatalogRepo) ListActiveProducts(context.Context) ([]Product, error) {
	out := make([]Product, 0, len(s.productsBySlug))
	for _, p := range s.productsBySlug {
		if p.Status == "active" {
			out = append(out, p)
		}
	}
	return out, nil
}
func (s *stubCatalogRepo) GetProductBySlug(_ context.Context, slug string) (Product, error) {
	p, ok := s.productsBySlug[slug]
	if !ok {
		return Product{}, ErrProductNotFound
	}
	return p, nil
}
func (s *stubCatalogRepo) ListCategories(context.Context) ([]Category, error)    { return nil, nil }
func (s *stubCatalogRepo) ListCollections(context.Context) ([]Collection, error) { return nil, nil }
func (s *stubCatalogRepo) ListAdminProducts(context.Context, AdminListFilter) (AdminProductListResult, error) {
	return AdminProductListResult{}, nil
}
func (s *stubCatalogRepo) CreateAdminProduct(_ context.Context, input CreateAdminProductInput) (AdminProduct, error) {
	s.createdInput = &input
	return AdminProduct{
		ID:             "prod-1",
		Name:           input.Name,
		Slug:           slugify(input.Name),
		PriceMinor:     input.PriceMinor,
		Status:         input.Status,
		AvailableStock: input.AvailableStock,
	}, nil
}
func (s *stubCatalogRepo) UpdateAdminProduct(context.Context, UpdateAdminProductInput) (AdminProduct, error) {
	return AdminProduct{}, nil
}
func (s *stubCatalogRepo) ArchiveAdminProduct(context.Context, string) (Product, error) {
	return Product{Status: "archived"}, nil
}

type allowAllStaffAuth struct{}

func (allowAllStaffAuth) RequireStaff(string) gin.HandlerFunc {
	return func(c *gin.Context) { c.Next() }
}

func TestDistributeStock(t *testing.T) {
	got := distributeStock(72, 3)
	want := []int32{24, 24, 24}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("distributeStock(72, 3)=%v, want %v", got, want)
	}

	got = distributeStock(10, 3)
	want = []int32{4, 3, 3}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("distributeStock(10, 3)=%v, want %v", got, want)
	}
}

func TestSlugifyAndSKU(t *testing.T) {
	if got := slugify("Essential Boxy Tee / Chalk"); got != "essential-boxy-tee-chalk" {
		t.Fatalf("unexpected slug: %q", got)
	}
	if got := buildVariantSKU("VYR-TEE-013", "essential-boxy-tee", "M", 3); got != "VYR-TEE-013-M" {
		t.Fatalf("unexpected multi-size SKU: %q", got)
	}
	if got := buildVariantSKU("VYR-ACC-011", "canvas-tote", "One size", 1); got != "VYR-ACC-011" {
		t.Fatalf("unexpected single-size SKU: %q", got)
	}
}

func TestStorefrontHidesDraftProductsAndReturnsVariants(t *testing.T) {
	gin.SetMode(gin.TestMode)
	repo := &stubCatalogRepo{
		productsBySlug: map[string]Product{
			"draft-tee": {ID: "1", Slug: "draft-tee", Status: "draft"},
			"active-tee": {
				ID:     "2",
				Name:   "Essential boxy tee",
				Slug:   "active-tee",
				Status: "active",
				Variants: []ProductVariant{
					{ID: "v1", SKU: "VYR-TEE-M", Size: "M", Color: "Chalk", AvailableStock: 12, IsActive: true},
				},
			},
		},
	}
	svc := NewService(repo)
	router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), nil)
	RegisterRoutes(router, NewHandler(svc), allowAllStaffAuth{})

	// Draft product returns 404
	wDraft := httptest.NewRecorder()
	router.ServeHTTP(wDraft, httptest.NewRequest(http.MethodGet, "/api/v1/storefront/products/draft-tee", nil))
	if wDraft.Code != http.StatusNotFound {
		t.Fatalf("draft product status=%d, want 404", wDraft.Code)
	}

	// Active product returns 200 with variants
	wActive := httptest.NewRecorder()
	router.ServeHTTP(wActive, httptest.NewRequest(http.MethodGet, "/api/v1/storefront/products/active-tee", nil))
	if wActive.Code != http.StatusOK {
		t.Fatalf("active product status=%d, want 200; body=%s", wActive.Code, wActive.Body.String())
	}
	var got Product
	if err := json.Unmarshal(wActive.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	if len(got.Variants) != 1 || got.Variants[0].AvailableStock != 12 {
		t.Fatalf("expected hydrated variant with stock 12, got %+v", got.Variants)
	}
}

func TestCreateAdminProductValidationAndDefaults(t *testing.T) {
	gin.SetMode(gin.TestMode)
	repo := &stubCatalogRepo{}
	svc := NewService(repo)
	router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), nil)
	RegisterRoutes(router, NewHandler(svc), allowAllStaffAuth{})

	// Invalid payload returns 422 with field errors
	wInvalid := httptest.NewRecorder()
	reqInvalid := httptest.NewRequest(http.MethodPost, "/api/v1/admin/products", bytes.NewBufferString(`{"name":"","price_minor":-10}`))
	reqInvalid.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(wInvalid, reqInvalid)
	if wInvalid.Code != http.StatusUnprocessableEntity {
		t.Fatalf("invalid create status=%d, want 422; body=%s", wInvalid.Code, wInvalid.Body.String())
	}

	// Valid payload returns 201 and normalizes defaults
	wOK := httptest.NewRecorder()
	reqOK := httptest.NewRequest(http.MethodPost, "/api/v1/admin/products", bytes.NewBufferString(`{
		"name": "Essential boxy tee",
		"category_id": "11111111-1111-1111-1111-111111111111",
		"price_minor": 89000,
		"status": "active",
		"sku": "vyr-tee-013",
		"sizes": ["S", "M", "L"],
		"available_stock": 30
	}`))
	reqOK.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(wOK, reqOK)
	if wOK.Code != http.StatusCreated {
		t.Fatalf("valid create status=%d, want 201; body=%s", wOK.Code, wOK.Body.String())
	}
	if repo.createdInput == nil || repo.createdInput.SKU != "VYR-TEE-013" || repo.createdInput.Color != "Chalk" {
		t.Fatalf("unexpected normalized input: %+v", repo.createdInput)
	}
}
