package catalog

import (
	"context"
	"fmt"
	"strings"
	"unicode"
)

type Service struct {
	repo Repository
}

func NewService(repo Repository) *Service {
	return &Service{
		repo: repo,
	}
}

func (s *Service) ListProducts(ctx context.Context) ([]Product, error) {
	return s.repo.ListProducts(ctx)
}

func (s *Service) ListActiveProducts(ctx context.Context) ([]Product, error) {
	return s.repo.ListActiveProducts(ctx)
}

func (s *Service) GetProductBySlug(ctx context.Context, slug string) (Product, error) {
	product, err := s.repo.GetProductBySlug(ctx, slug)
	if err != nil {
		return Product{}, err
	}
	if product.Status != "active" {
		return Product{}, ErrProductNotFound
	}
	return product, nil
}

func (s *Service) ListCategories(ctx context.Context) ([]Category, error) {
	return s.repo.ListCategories(ctx)
}

func (s *Service) ListCollections(ctx context.Context) ([]Collection, error) {
	return s.repo.ListCollections(ctx)
}

func (s *Service) ListAdminProducts(ctx context.Context, filter AdminListFilter) (AdminProductListResult, error) {
	switch filter.Status {
	case "", "all", "active", "draft", "archived":
	default:
		filter.Status = "all"
	}
	switch filter.Sort {
	case "", "newest", "price_asc", "price_desc":
	default:
		filter.Sort = "newest"
	}
	if filter.Page < 1 {
		filter.Page = 1
	}
	if filter.Limit < 1 {
		filter.Limit = 8
	}
	if filter.Limit > 100 {
		filter.Limit = 100
	}
	filter.Search = strings.TrimSpace(filter.Search)
	return s.repo.ListAdminProducts(ctx, filter)
}

func (s *Service) CreateAdminProduct(ctx context.Context, input CreateAdminProductInput) (AdminProduct, error) {
	fields := validateProductFields(input.Name, input.CategoryID, input.PriceMinor, input.Status, input.AvailableStock)
	if len(fields) > 0 {
		return AdminProduct{}, &ValidationError{Fields: fields}
	}

	input.Name = strings.TrimSpace(input.Name)
	input.Description = strings.TrimSpace(input.Description)
	if input.Status == "" {
		input.Status = "draft"
	}
	input.Color = strings.TrimSpace(input.Color)
	if input.Color == "" {
		input.Color = "Chalk"
	}
	input.Sizes = normalizeSizes(input.Sizes)
	if len(input.Sizes) == 0 {
		input.Sizes = []string{"One size"}
	}
	input.SKU = strings.ToUpper(strings.TrimSpace(input.SKU))

	return s.repo.CreateAdminProduct(ctx, input)
}

func (s *Service) UpdateAdminProduct(ctx context.Context, input UpdateAdminProductInput) (AdminProduct, error) {
	stock := int32(0)
	if input.AvailableStock != nil {
		stock = *input.AvailableStock
	}
	fields := validateProductFields(input.Name, input.CategoryID, input.PriceMinor, input.Status, stock)
	if strings.TrimSpace(input.ID) == "" {
		fields["id"] = "Product ID is required."
	}
	if len(fields) > 0 {
		return AdminProduct{}, &ValidationError{Fields: fields}
	}

	input.Name = strings.TrimSpace(input.Name)
	input.Description = strings.TrimSpace(input.Description)
	if input.Status == "" {
		input.Status = "draft"
	}
	input.Color = strings.TrimSpace(input.Color)
	if input.Color == "" {
		input.Color = "Chalk"
	}
	input.Sizes = normalizeSizes(input.Sizes)
	input.SKU = strings.ToUpper(strings.TrimSpace(input.SKU))

	return s.repo.UpdateAdminProduct(ctx, input)
}

func (s *Service) ArchiveAdminProduct(ctx context.Context, id string) (Product, error) {
	if strings.TrimSpace(id) == "" {
		return Product{}, ErrProductNotFound
	}
	return s.repo.ArchiveAdminProduct(ctx, id)
}

func validateProductFields(name, categoryID string, priceMinor int64, status string, stock int32) map[string]string {
	fields := make(map[string]string)

	trimmedName := strings.TrimSpace(name)
	if len(trimmedName) < 2 {
		fields["name"] = "Product name must be at least 2 characters."
	} else if len(trimmedName) > 200 {
		fields["name"] = "Product name must be 200 characters or fewer."
	}

	if strings.TrimSpace(categoryID) == "" {
		fields["category_id"] = "Please select a category."
	}

	if priceMinor < 0 {
		fields["price_minor"] = "Price cannot be negative."
	}

	if stock < 0 {
		fields["available_stock"] = "Available stock cannot be negative."
	}

	if status != "" && status != "draft" && status != "active" && status != "archived" {
		fields["status"] = "Status must be draft, active, or archived."
	}

	return fields
}

func normalizeSizes(sizes []string) []string {
	seen := make(map[string]bool, len(sizes))
	out := make([]string, 0, len(sizes))
	for _, raw := range sizes {
		s := strings.TrimSpace(raw)
		if s == "" {
			continue
		}
		key := strings.ToUpper(s)
		if seen[key] {
			continue
		}
		seen[key] = true
		out = append(out, s)
	}
	return out
}

// distributeStock splits total stock evenly across n variants so their sum equals total.
func distributeStock(total int32, n int) []int32 {
	if n <= 0 {
		return nil
	}
	if total < 0 {
		total = 0
	}
	out := make([]int32, n)
	base := total / int32(n)
	rem := int(total % int32(n))
	for i := 0; i < n; i++ {
		out[i] = base
		if i < rem {
			out[i]++
		}
	}
	return out
}

func slugify(input string) string {
	var b strings.Builder
	prevDash := false
	for _, r := range strings.ToLower(strings.TrimSpace(input)) {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			b.WriteRune(r)
			prevDash = false
		} else if !prevDash && b.Len() > 0 {
			b.WriteByte('-')
			prevDash = true
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		return "vayro-piece"
	}
	if len(out) > 160 {
		out = strings.TrimRight(out[:160], "-")
	}
	return out
}

func buildVariantSKU(baseSKU, slug, size string, totalSizes int) string {
	prefix := strings.ToUpper(strings.TrimSpace(baseSKU))
	if prefix == "" {
		cleanSlug := strings.ToUpper(strings.ReplaceAll(slug, "-", ""))
		if len(cleanSlug) > 8 {
			cleanSlug = cleanSlug[:8]
		}
		prefix = "VYR-" + cleanSlug
	}
	if totalSizes <= 1 {
		return prefix
	}
	sizeCode := strings.ToUpper(strings.ReplaceAll(strings.TrimSpace(size), " ", ""))
	return fmt.Sprintf("%s-%s", prefix, sizeCode)
}
