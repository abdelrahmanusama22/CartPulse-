package catalog

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"vayro/backend/internal/dbgen"
	"vayro/backend/internal/platform/database"
)

type Repository interface {
	ListProducts(ctx context.Context) ([]Product, error)
	ListActiveProducts(ctx context.Context) ([]Product, error)
	GetProductBySlug(ctx context.Context, slug string) (Product, error)

	ListCategories(ctx context.Context) ([]Category, error)
	ListCollections(ctx context.Context) ([]Collection, error)
	ListAdminProducts(ctx context.Context, filter AdminListFilter) (AdminProductListResult, error)
	CreateAdminProduct(ctx context.Context, input CreateAdminProductInput) (AdminProduct, error)
	UpdateAdminProduct(ctx context.Context, input UpdateAdminProductInput) (AdminProduct, error)
	ArchiveAdminProduct(ctx context.Context, id string) (Product, error)
}

type PostgresRepository struct {
	pool    *pgxpool.Pool
	queries *dbgen.Queries
}

func NewRepository(pool *pgxpool.Pool, queries *dbgen.Queries) Repository {
	return &PostgresRepository{
		pool:    pool,
		queries: queries,
	}
}

func (r *PostgresRepository) ListProducts(ctx context.Context) ([]Product, error) {
	rows, err := r.queries.ListProducts(ctx)
	if err != nil {
		return nil, err
	}
	return r.hydrateProducts(ctx, rows)
}

func (r *PostgresRepository) ListActiveProducts(ctx context.Context) ([]Product, error) {
	rows, err := r.queries.ListActiveProducts(ctx)
	if err != nil {
		return nil, err
	}
	return r.hydrateProducts(ctx, rows)
}

func (r *PostgresRepository) GetProductBySlug(ctx context.Context, slug string) (Product, error) {
	row, err := r.queries.GetProductBySlug(ctx, slug)
	if errors.Is(err, pgx.ErrNoRows) {
		return Product{}, ErrProductNotFound
	}
	if err != nil {
		return Product{}, err
	}

	hydrated, err := r.hydrateProducts(ctx, []dbgen.Product{row})
	if err != nil {
		return Product{}, err
	}
	return hydrated[0], nil
}

func (r *PostgresRepository) hydrateProducts(ctx context.Context, rows []dbgen.Product) ([]Product, error) {
	if len(rows) == 0 {
		return []Product{}, nil
	}

	ids := make([]pgtype.UUID, 0, len(rows))
	for _, row := range rows {
		ids = append(ids, row.ID)
	}

	categories, err := r.queries.ListCategories(ctx)
	if err != nil {
		return nil, err
	}
	catNameByID := make(map[string]string, len(categories))
	for _, c := range categories {
		catNameByID[c.ID.String()] = c.Name
	}

	variantRows, err := r.queries.ListVariantsWithStockByProductIDs(ctx, ids)
	if err != nil {
		return nil, err
	}
	variantsByProduct := make(map[string][]ProductVariant, len(rows))
	for _, vr := range variantRows {
		pid := vr.ProductID.String()
		variantsByProduct[pid] = append(variantsByProduct[pid], mapVariantRow(vr))
	}

	imageRows, err := r.queries.ListImagesByProductIDs(ctx, ids)
	if err != nil {
		return nil, err
	}
	imagesByProduct := make(map[string][]ProductImage, len(rows))
	for _, ir := range imageRows {
		pid := ir.ProductID.String()
		imagesByProduct[pid] = append(imagesByProduct[pid], mapImageRow(ir))
	}

	products := make([]Product, 0, len(rows))
	for _, row := range rows {
		p := mapProduct(row)
		p.CategoryName = catNameByID[p.CategoryID]
		if v := variantsByProduct[p.ID]; v != nil {
			p.Variants = v
		}
		if imgs := imagesByProduct[p.ID]; imgs != nil {
			p.Images = imgs
		}
		products = append(products, p)
	}
	return products, nil
}

func (r *PostgresRepository) ListCategories(ctx context.Context) ([]Category, error) {
	rows, err := r.queries.ListCategories(ctx)
	if err != nil {
		return nil, err
	}
	items := make([]Category, 0, len(rows))
	for _, row := range rows {
		var desc *string
		if row.Description.Valid {
			v := row.Description.String
			desc = &v
		}
		items = append(items, Category{
			ID:          row.ID.String(),
			Name:        row.Name,
			Slug:        row.Slug,
			Description: desc,
			CreatedAt:   row.CreatedAt.Time,
			UpdatedAt:   row.UpdatedAt.Time,
		})
	}
	return items, nil
}

func (r *PostgresRepository) ListCollections(ctx context.Context) ([]Collection, error) {
	rows, err := r.queries.ListCollections(ctx)
	if err != nil {
		return nil, err
	}
	items := make([]Collection, 0, len(rows))
	for _, row := range rows {
		var desc *string
		if row.Description.Valid {
			v := row.Description.String
			desc = &v
		}
		items = append(items, Collection{
			ID:          row.ID.String(),
			Name:        row.Name,
			Slug:        row.Slug,
			Description: desc,
			CreatedAt:   row.CreatedAt.Time,
			UpdatedAt:   row.UpdatedAt.Time,
		})
	}
	return items, nil
}

func (r *PostgresRepository) ListAdminProducts(ctx context.Context, filter AdminListFilter) (AdminProductListResult, error) {
	offset := (filter.Page - 1) * filter.Limit

	countsRow, err := r.queries.GetAdminProductCounts(ctx)
	if err != nil {
		return AdminProductListResult{}, err
	}

	filteredTotal, err := r.queries.CountAdminProductsFiltered(ctx, dbgen.CountAdminProductsFilteredParams{
		Status: filter.Status,
		Search: filter.Search,
	})
	if err != nil {
		return AdminProductListResult{}, err
	}

	rows, err := r.queries.ListAdminProducts(ctx, dbgen.ListAdminProductsParams{
		Status: filter.Status,
		Search: filter.Search,
		Sort:   filter.Sort,
		Limit:  filter.Limit,
		Offset: offset,
	})
	if err != nil {
		return AdminProductListResult{}, err
	}

	ids := make([]pgtype.UUID, 0, len(rows))
	for _, row := range rows {
		ids = append(ids, row.ID)
	}

	variantsByProduct := make(map[string][]ProductVariant, len(rows))
	imagesByProduct := make(map[string][]ProductImage, len(rows))

	if len(ids) > 0 {
		vRows, err := r.queries.ListVariantsWithStockByProductIDs(ctx, ids)
		if err != nil {
			return AdminProductListResult{}, err
		}
		for _, vr := range vRows {
			pid := vr.ProductID.String()
			variantsByProduct[pid] = append(variantsByProduct[pid], mapVariantRow(vr))
		}

		iRows, err := r.queries.ListImagesByProductIDs(ctx, ids)
		if err != nil {
			return AdminProductListResult{}, err
		}
		for _, ir := range iRows {
			pid := ir.ProductID.String()
			imagesByProduct[pid] = append(imagesByProduct[pid], mapImageRow(ir))
		}
	}

	items := make([]AdminProduct, 0, len(rows))
	for _, row := range rows {
		var collectionID *string
		if row.CollectionID.Valid {
			v := row.CollectionID.String()
			collectionID = &v
		}
		var desc *string
		if row.Description.Valid {
			v := row.Description.String
			desc = &v
		}
		pid := row.ID.String()
		variants := variantsByProduct[pid]
		if variants == nil {
			variants = []ProductVariant{}
		}
		images := imagesByProduct[pid]
		if images == nil {
			images = []ProductImage{}
		}
		items = append(items, AdminProduct{
			ID:              pid,
			CategoryID:      row.CategoryID.String(),
			CategoryName:    row.CategoryName,
			CollectionID:    collectionID,
			CollectionName:  row.CollectionName,
			Name:            row.Name,
			Slug:            row.Slug,
			Description:     desc,
			PriceMinor:      row.PriceMinor,
			Status:          row.Status,
			PrimarySKU:      row.PrimarySku,
			VariantsCount:   row.VariantsCount,
			AvailableStock:  row.AvailableStock,
			PrimaryImageURL: row.PrimaryImageUrl,
			Variants:        variants,
			Images:          images,
			CreatedAt:       row.CreatedAt.Time,
			UpdatedAt:       row.UpdatedAt.Time,
		})
	}

	totalPages := int32(1)
	if filteredTotal > 0 {
		totalPages = (filteredTotal + filter.Limit - 1) / filter.Limit
	}

	return AdminProductListResult{
		Data: items,
		Counts: AdminProductCounts{
			Total:    countsRow.Total,
			Active:   countsRow.Active,
			Draft:    countsRow.Draft,
			Archived: countsRow.Archived,
		},
		Pagination: AdminPagePagination{
			Page:       filter.Page,
			Limit:      filter.Limit,
			Total:      filteredTotal,
			TotalPages: totalPages,
			HasMore:    filter.Page < totalPages,
		},
	}, nil
}

func (r *PostgresRepository) CreateAdminProduct(ctx context.Context, input CreateAdminProductInput) (AdminProduct, error) {
	catID, err := parseUUID(input.CategoryID)
	if err != nil {
		return AdminProduct{}, ErrCategoryNotFound
	}
	var colID pgtype.UUID
	if input.CollectionID != nil && strings.TrimSpace(*input.CollectionID) != "" {
		colID, err = parseUUID(*input.CollectionID)
		if err != nil {
			return AdminProduct{}, &ValidationError{Fields: map[string]string{"collection_id": "Invalid collection ID."}}
		}
	}

	var result AdminProduct
	err = database.WithTx(ctx, r.pool, func(tx pgx.Tx) error {
		q := r.queries.WithTx(tx)

		cat, err := q.GetCategoryByID(ctx, catID)
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrCategoryNotFound
		}
		if err != nil {
			return err
		}

		slug, err := ensureUniqueSlug(ctx, q, slugify(input.Name))
		if err != nil {
			return err
		}

		created, err := q.CreateProduct(ctx, dbgen.CreateProductParams{
			CategoryID:   catID,
			CollectionID: colID,
			Name:         input.Name,
			Slug:         slug,
			Description:  optionalText(input.Description),
			PriceMinor:   input.PriceMinor,
			Status:       input.Status,
		})
		if err != nil {
			return mapWriteError(err)
		}

		stockPerSize := distributeStock(input.AvailableStock, len(input.Sizes))
		variants := make([]ProductVariant, 0, len(input.Sizes))
		var totalAvail int32

		for idx, size := range input.Sizes {
			variantSKU := buildVariantSKU(input.SKU, slug, size, len(input.Sizes))
			v, err := q.CreateProductVariant(ctx, dbgen.CreateProductVariantParams{
				ProductID: created.ID,
				Sku:       variantSKU,
				Color:     input.Color,
				Size:      size,
				IsActive:  true,
			})
			if err != nil {
				return mapWriteError(err)
			}

			onHand := stockPerSize[idx]
			level, err := q.UpsertInventoryLevel(ctx, dbgen.UpsertInventoryLevelParams{
				VariantID:         v.ID,
				OnHand:            onHand,
				LowStockThreshold: 10,
			})
			if err != nil {
				return err
			}

			if onHand > 0 {
				if _, err := q.CreateInventoryMovement(ctx, dbgen.CreateInventoryMovementParams{
					VariantID:    v.ID,
					MovementType: "restock",
					Quantity:     onHand,
					Reason:       pgtype.Text{String: "Initial stock on product creation", Valid: true},
				}); err != nil {
					return err
				}
			}

			avail := level.OnHand - level.Reserved
			totalAvail += avail
			variants = append(variants, ProductVariant{
				ID:             v.ID.String(),
				ProductID:      created.ID.String(),
				SKU:            v.Sku,
				Color:          v.Color,
				Size:           v.Size,
				IsActive:       v.IsActive,
				OnHand:         level.OnHand,
				Reserved:       level.Reserved,
				AvailableStock: avail,
			})
		}

		images := []ProductImage{}
		primaryImgURL := ""
		if strings.TrimSpace(input.ImageURL) != "" {
			alt := input.AltText
			if alt == "" {
				alt = input.Name
			}
			img, err := q.CreateProductImage(ctx, dbgen.CreateProductImageParams{
				ProductID: created.ID,
				ImageUrl:  strings.TrimSpace(input.ImageURL),
				AltText:   optionalText(alt),
				SortOrder: 0,
				IsPrimary: true,
			})
			if err != nil {
				return err
			}
			primaryImgURL = img.ImageUrl
			images = append(images, mapImageRow(img))
		}

		var descPtr *string
		if created.Description.Valid {
			v := created.Description.String
			descPtr = &v
		}
		var colPtr *string
		if created.CollectionID.Valid {
			v := created.CollectionID.String()
			colPtr = &v
		}
		primarySKU := ""
		if len(variants) > 0 {
			primarySKU = variants[0].SKU
		}

		result = AdminProduct{
			ID:              created.ID.String(),
			CategoryID:      created.CategoryID.String(),
			CategoryName:    cat.Name,
			CollectionID:    colPtr,
			Name:            created.Name,
			Slug:            created.Slug,
			Description:     descPtr,
			PriceMinor:      created.PriceMinor,
			Status:          created.Status,
			PrimarySKU:      primarySKU,
			VariantsCount:   int32(len(variants)),
			AvailableStock:  totalAvail,
			PrimaryImageURL: primaryImgURL,
			Variants:        variants,
			Images:          images,
			CreatedAt:       created.CreatedAt.Time,
			UpdatedAt:       created.UpdatedAt.Time,
		}
		return nil
	})
	if err != nil {
		return AdminProduct{}, err
	}
	return result, nil
}

func (r *PostgresRepository) UpdateAdminProduct(ctx context.Context, input UpdateAdminProductInput) (AdminProduct, error) {
	prodID, err := parseUUID(input.ID)
	if err != nil {
		return AdminProduct{}, ErrProductNotFound
	}
	catID, err := parseUUID(input.CategoryID)
	if err != nil {
		return AdminProduct{}, ErrCategoryNotFound
	}
	var colID pgtype.UUID
	if input.CollectionID != nil && strings.TrimSpace(*input.CollectionID) != "" {
		colID, err = parseUUID(*input.CollectionID)
		if err != nil {
			return AdminProduct{}, &ValidationError{Fields: map[string]string{"collection_id": "Invalid collection ID."}}
		}
	}

	var result AdminProduct
	err = database.WithTx(ctx, r.pool, func(tx pgx.Tx) error {
		q := r.queries.WithTx(tx)

		cat, err := q.GetCategoryByID(ctx, catID)
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrCategoryNotFound
		}
		if err != nil {
			return err
		}

		updated, err := q.UpdateProduct(ctx, dbgen.UpdateProductParams{
			ID:           prodID,
			CategoryID:   catID,
			CollectionID: colID,
			Name:         input.Name,
			Description:  optionalText(input.Description),
			PriceMinor:   input.PriceMinor,
			Status:       input.Status,
		})
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrProductNotFound
		}
		if err != nil {
			return mapWriteError(err)
		}

		existingVariants, err := q.ListProductVariantsWithStock(ctx, prodID)
		if err != nil {
			return err
		}

		// Add any newly requested sizes that do not exist yet on this product.
		if len(input.Sizes) > 0 {
			existingBySize := make(map[string]bool, len(existingVariants))
			for _, ev := range existingVariants {
				existingBySize[strings.ToUpper(ev.Size)] = true
			}
			for _, size := range input.Sizes {
				if existingBySize[strings.ToUpper(size)] {
					continue
				}
				sku := buildVariantSKU(input.SKU, updated.Slug, size, len(input.Sizes)+len(existingVariants))
				v, err := q.CreateProductVariant(ctx, dbgen.CreateProductVariantParams{
					ProductID: prodID,
					Sku:       sku,
					Color:     input.Color,
					Size:      size,
					IsActive:  true,
				})
				if err != nil {
					return mapWriteError(err)
				}
				if _, err := q.UpsertInventoryLevel(ctx, dbgen.UpsertInventoryLevelParams{
					VariantID:         v.ID,
					OnHand:            0,
					LowStockThreshold: 10,
				}); err != nil {
					return err
				}
			}
			existingVariants, err = q.ListProductVariantsWithStock(ctx, prodID)
			if err != nil {
				return err
			}
		}

		// If caller supplied a new total available stock, distribute and record movements atomically.
		if input.AvailableStock != nil && len(existingVariants) > 0 {
			currentTotal := int32(0)
			for _, ev := range existingVariants {
				currentTotal += ev.AvailableStock
			}
			if *input.AvailableStock != currentTotal {
				targets := distributeStock(*input.AvailableStock, len(existingVariants))
				for idx, ev := range existingVariants {
					desiredOnHand := targets[idx] + ev.Reserved
					delta := desiredOnHand - ev.OnHand
					if delta == 0 {
						continue
					}
					if _, err := q.UpsertInventoryLevel(ctx, dbgen.UpsertInventoryLevelParams{
						VariantID:         ev.ID,
						OnHand:            desiredOnHand,
						LowStockThreshold: 10,
					}); err != nil {
						return err
					}
					moveType := "adjustment"
					if delta > 0 {
						moveType = "restock"
					}
					if _, err := q.CreateInventoryMovement(ctx, dbgen.CreateInventoryMovementParams{
						VariantID:    ev.ID,
						MovementType: moveType,
						Quantity:     delta,
						Reason:       pgtype.Text{String: "Stock updated from product editor", Valid: true},
					}); err != nil {
						return err
					}
				}
				existingVariants, err = q.ListProductVariantsWithStock(ctx, prodID)
				if err != nil {
					return err
				}
			}
		}

		// Replace primary image if a new image URL was provided.
		if input.ImageURL != nil && strings.TrimSpace(*input.ImageURL) != "" {
			if err := q.ClearPrimaryProductImages(ctx, prodID); err != nil {
				return err
			}
			alt := input.AltText
			if alt == "" {
				alt = updated.Name
			}
			if _, err := q.CreateProductImage(ctx, dbgen.CreateProductImageParams{
				ProductID: prodID,
				ImageUrl:  strings.TrimSpace(*input.ImageURL),
				AltText:   optionalText(alt),
				SortOrder: 0,
				IsPrimary: true,
			}); err != nil {
				return err
			}
		}

		imgRows, err := q.ListProductImages(ctx, prodID)
		if err != nil {
			return err
		}

		variants := make([]ProductVariant, 0, len(existingVariants))
		var totalAvail int32
		primarySKU := ""
		for _, vr := range existingVariants {
			mv := mapVariantRow(vr)
			if primarySKU == "" {
				primarySKU = mv.SKU
			}
			totalAvail += mv.AvailableStock
			variants = append(variants, mv)
		}

		images := make([]ProductImage, 0, len(imgRows))
		primaryImgURL := ""
		for _, ir := range imgRows {
			mi := mapImageRow(ir)
			if primaryImgURL == "" {
				primaryImgURL = mi.ImageURL
			}
			images = append(images, mi)
		}

		var descPtr *string
		if updated.Description.Valid {
			v := updated.Description.String
			descPtr = &v
		}
		var colPtr *string
		if updated.CollectionID.Valid {
			v := updated.CollectionID.String()
			colPtr = &v
		}

		result = AdminProduct{
			ID:              updated.ID.String(),
			CategoryID:      updated.CategoryID.String(),
			CategoryName:    cat.Name,
			CollectionID:    colPtr,
			Name:            updated.Name,
			Slug:            updated.Slug,
			Description:     descPtr,
			PriceMinor:      updated.PriceMinor,
			Status:          updated.Status,
			PrimarySKU:      primarySKU,
			VariantsCount:   int32(len(variants)),
			AvailableStock:  totalAvail,
			PrimaryImageURL: primaryImgURL,
			Variants:        variants,
			Images:          images,
			CreatedAt:       updated.CreatedAt.Time,
			UpdatedAt:       updated.UpdatedAt.Time,
		}
		return nil
	})
	if err != nil {
		return AdminProduct{}, err
	}
	return result, nil
}

func (r *PostgresRepository) ArchiveAdminProduct(ctx context.Context, id string) (Product, error) {
	prodID, err := parseUUID(id)
	if err != nil {
		return Product{}, ErrProductNotFound
	}
	row, err := r.queries.ArchiveProduct(ctx, prodID)
	if errors.Is(err, pgx.ErrNoRows) {
		return Product{}, ErrProductNotFound
	}
	if err != nil {
		return Product{}, err
	}
	return mapProduct(row), nil
}

func ensureUniqueSlug(ctx context.Context, q *dbgen.Queries, base string) (string, error) {
	candidate := base
	for i := 1; i <= 50; i++ {
		exists, err := q.ProductSlugExists(ctx, candidate)
		if err != nil {
			return "", err
		}
		if !exists {
			return candidate, nil
		}
		candidate = fmt.Sprintf("%s-%d", base, i+1)
	}
	return fmt.Sprintf("%s-item", base), nil
}

func mapWriteError(err error) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		switch pgErr.Code {
		case "23505":
			if strings.Contains(pgErr.ConstraintName, "sku") {
				return ErrDuplicateSKU
			}
			return &ValidationError{Fields: map[string]string{"sku": "A duplicate SKU or variant combination already exists."}}
		case "23503":
			return ErrCategoryNotFound
		}
	}
	return err
}

func mapProduct(row dbgen.Product) Product {
	var collectionID *string
	var description *string

	if row.CollectionID.Valid {
		value := row.CollectionID.String()
		collectionID = &value
	}
	if row.Description.Valid {
		value := row.Description.String
		description = &value
	}

	return Product{
		ID:           row.ID.String(),
		CategoryID:   row.CategoryID.String(),
		CollectionID: collectionID,
		Name:         row.Name,
		Slug:         row.Slug,
		Description:  description,
		PriceMinor:   row.PriceMinor,
		Status:       row.Status,
		Variants:     []ProductVariant{},
		Images:       []ProductImage{},
		CreatedAt:    row.CreatedAt.Time,
		UpdatedAt:    row.UpdatedAt.Time,
	}
}

func mapVariantRow(row dbgen.ProductVariantWithStockRow) ProductVariant {
	return ProductVariant{
		ID:             row.ID.String(),
		ProductID:      row.ProductID.String(),
		SKU:            row.Sku,
		Color:          row.Color,
		Size:           row.Size,
		IsActive:       row.IsActive,
		OnHand:         row.OnHand,
		Reserved:       row.Reserved,
		AvailableStock: row.AvailableStock,
	}
}

func mapImageRow(row dbgen.ProductImage) ProductImage {
	var alt *string
	if row.AltText.Valid {
		v := row.AltText.String
		alt = &v
	}
	return ProductImage{
		ID:        row.ID.String(),
		ProductID: row.ProductID.String(),
		ImageURL:  row.ImageUrl,
		AltText:   alt,
		SortOrder: row.SortOrder,
		IsPrimary: row.IsPrimary,
		CreatedAt: row.CreatedAt.Time,
	}
}

func parseUUID(raw string) (pgtype.UUID, error) {
	var id pgtype.UUID
	if err := id.Scan(strings.TrimSpace(raw)); err != nil {
		return pgtype.UUID{}, err
	}
	return id, nil
}

func optionalText(s string) pgtype.Text {
	trimmed := strings.TrimSpace(s)
	if trimmed == "" {
		return pgtype.Text{Valid: false}
	}
	return pgtype.Text{String: trimmed, Valid: true}
}
