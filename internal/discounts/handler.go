package discounts

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	httpserver "vayro/backend/internal/platform/http"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

type createDiscountRequest struct {
	Code          string `json:"code"`
	DiscountType  string `json:"discount_type"`
	Value         int64  `json:"value"`
	MinOrderMinor int64  `json:"min_order_minor"`
	MaxUses       *int32 `json:"max_uses"`
	Status        string `json:"status"`
}

type updateDiscountStatusRequest struct {
	Status string `json:"status"`
}

type validateDiscountRequest struct {
	Code          string `json:"code"`
	SubtotalMinor int64  `json:"subtotal_minor"`
}

func (h *Handler) ListAdminDiscounts(c *gin.Context) {
	items, err := h.service.List(c.Request.Context())
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load discounts.")
		return
	}
	httpserver.WriteList(c, items, httpserver.Pagination{NextCursor: nil, HasMore: false})
}

func (h *Handler) CreateAdminDiscount(c *gin.Context) {
	var req createDiscountRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	created, err := h.service.Create(c.Request.Context(), CreateDiscountInput{
		Code:          req.Code,
		DiscountType:  req.DiscountType,
		Value:         req.Value,
		MinOrderMinor: req.MinOrderMinor,
		MaxUses:       req.MaxUses,
		Status:        req.Status,
	})
	if err != nil {
		writeDiscountError(c, err)
		return
	}
	c.JSON(http.StatusCreated, created)
}

func (h *Handler) UpdateAdminDiscountStatus(c *gin.Context) {
	var req updateDiscountStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	updated, err := h.service.UpdateStatus(c.Request.Context(), c.Param("id"), req.Status)
	if err != nil {
		writeDiscountError(c, err)
		return
	}
	c.JSON(http.StatusOK, updated)
}

func (h *Handler) ValidateStorefrontDiscount(c *gin.Context) {
	var req validateDiscountRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	res, err := h.service.ValidateCode(c.Request.Context(), req.Code, req.SubtotalMinor)
	if err != nil {
		writeDiscountError(c, err)
		return
	}
	c.JSON(http.StatusOK, res)
}

func writeDiscountError(c *gin.Context, err error) {
	var valErr *ValidationError
	if errors.As(err, &valErr) {
		httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Please check the discount fields.", valErr.Fields)
		return
	}
	var minErr *MinOrderError
	if errors.As(err, &minErr) {
		httpserver.WriteError(c, http.StatusUnprocessableEntity, "MIN_ORDER_NOT_MET", minErr.Error())
		return
	}
	switch {
	case errors.Is(err, ErrDiscountDuplicate):
		httpserver.WriteFieldError(c, http.StatusConflict, "DUPLICATE_CODE", "A discount with this code already exists.", map[string]string{
			"code": "This code is already in use.",
		})
	case errors.Is(err, ErrDiscountNotFound):
		httpserver.WriteError(c, http.StatusNotFound, "NOT_FOUND", "Discount code not found.")
	case errors.Is(err, ErrDiscountInactive):
		httpserver.WriteError(c, http.StatusUnprocessableEntity, "DISCOUNT_INACTIVE", "This discount code is currently paused.")
	case errors.Is(err, ErrDiscountExhausted):
		httpserver.WriteError(c, http.StatusConflict, "DISCOUNT_EXHAUSTED", "This discount code has reached its usage limit.")
	default:
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Discount request failed.")
	}
}
