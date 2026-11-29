package catalog

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	httpserver "vayro/backend/internal/platform/http"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{
		service: service,
	}
}

type createAdminProductRequest struct {
	Name           string   `json:"name"`
	Description    string   `json:"description"`
	CategoryID     string   `json:"category_id"`
	CollectionID   *string  `json:"collection_id"`
	PriceMinor     int64    `json:"price_minor"`
	Status         string   `json:"status"`
	SKU            string   `json:"sku"`
	Color          string   `json:"color"`
	Sizes          []string `json:"sizes"`
	AvailableStock int32    `json:"available_stock"`
	ImageURL       string   `json:"image_url"`
	AltText        string   `json:"alt_text"`
}

type updateAdminProductRequest struct {
	Name           string   `json:"name"`
	Description    string   `json:"description"`
	CategoryID     string   `json:"category_id"`
	CollectionID   *string  `json:"collection_id"`
	PriceMinor     int64    `json:"price_minor"`
	Status         string   `json:"status"`
	SKU            string   `json:"sku"`
	Color          string   `json:"color"`
	Sizes          []string `json:"sizes"`
	AvailableStock *int32   `json:"available_stock"`
	ImageURL       *string  `json:"image_url"`
	AltText        string   `json:"alt_text"`
}

func (h *Handler) ListActiveProducts(c *gin.Context) {
	products, err := h.service.ListActiveProducts(c.Request.Context())
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to retrieve products.")
		return
	}

	httpserver.WriteList(c, products, httpserver.Pagination{
		NextCursor: nil,
		HasMore:    false,
	})
}

func (h *Handler) GetProductBySlug(c *gin.Context) {
	slug := c.Param("slug")

	product, err := h.service.GetProductBySlug(c.Request.Context(), slug)
	if errors.Is(err, ErrProductNotFound) {
		httpserver.WriteError(c, http.StatusNotFound, "NOT_FOUND", "Product not found.")
		return
	}
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to retrieve product.")
		return
	}

	c.JSON(http.StatusOK, product)
}

func (h *Handler) ListAdminCategories(c *gin.Context) {
	categories, err := h.service.ListCategories(c.Request.Context())
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load categories.")
		return
	}
	httpserver.WriteList(c, categories, httpserver.Pagination{NextCursor: nil, HasMore: false})
}

func (h *Handler) ListAdminCollections(c *gin.Context) {
	collections, err := h.service.ListCollections(c.Request.Context())
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load collections.")
		return
	}
	httpserver.WriteList(c, collections, httpserver.Pagination{NextCursor: nil, HasMore: false})
}

func (h *Handler) ListAdminProducts(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "8"))

	res, err := h.service.ListAdminProducts(c.Request.Context(), AdminListFilter{
		Status: c.DefaultQuery("status", "all"),
		Search: c.Query("search"),
		Sort:   c.DefaultQuery("sort", "newest"),
		Page:   int32(page),
		Limit:  int32(limit),
	})
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load admin products.")
		return
	}
	c.JSON(http.StatusOK, res)
}

func (h *Handler) CreateAdminProduct(c *gin.Context) {
	var req createAdminProductRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	product, err := h.service.CreateAdminProduct(c.Request.Context(), CreateAdminProductInput{
		Name:           req.Name,
		Description:    req.Description,
		CategoryID:     req.CategoryID,
		CollectionID:   req.CollectionID,
		PriceMinor:     req.PriceMinor,
		Status:         req.Status,
		SKU:            req.SKU,
		Color:          req.Color,
		Sizes:          req.Sizes,
		AvailableStock: req.AvailableStock,
		ImageURL:       req.ImageURL,
		AltText:        req.AltText,
	})
	if err != nil {
		writeCatalogError(c, err)
		return
	}

	c.JSON(http.StatusCreated, product)
}

func (h *Handler) UpdateAdminProduct(c *gin.Context) {
	var req updateAdminProductRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	product, err := h.service.UpdateAdminProduct(c.Request.Context(), UpdateAdminProductInput{
		ID:             c.Param("id"),
		Name:           req.Name,
		Description:    req.Description,
		CategoryID:     req.CategoryID,
		CollectionID:   req.CollectionID,
		PriceMinor:     req.PriceMinor,
		Status:         req.Status,
		SKU:            req.SKU,
		Color:          req.Color,
		Sizes:          req.Sizes,
		AvailableStock: req.AvailableStock,
		ImageURL:       req.ImageURL,
		AltText:        req.AltText,
	})
	if err != nil {
		writeCatalogError(c, err)
		return
	}

	c.JSON(http.StatusOK, product)
}

func (h *Handler) ArchiveAdminProduct(c *gin.Context) {
	product, err := h.service.ArchiveAdminProduct(c.Request.Context(), c.Param("id"))
	if err != nil {
		writeCatalogError(c, err)
		return
	}

	c.JSON(http.StatusOK, product)
}

func writeCatalogError(c *gin.Context, err error) {
	var valErr *ValidationError
	if errors.As(err, &valErr) {
		httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Please check the highlighted fields.", valErr.Fields)
		return
	}
	switch {
	case errors.Is(err, ErrProductNotFound):
		httpserver.WriteError(c, http.StatusNotFound, "NOT_FOUND", "Product not found.")
	case errors.Is(err, ErrCategoryNotFound):
		httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "INVALID_CATEGORY", "Selected category does not exist.", map[string]string{
			"category_id": "Please select a valid category.",
		})
	case errors.Is(err, ErrDuplicateSKU):
		httpserver.WriteFieldError(c, http.StatusConflict, "DUPLICATE_SKU", "A product variant with this SKU already exists.", map[string]string{
			"sku": "This SKU is already in use.",
		})
	default:
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Catalog operation failed.")
	}
}
