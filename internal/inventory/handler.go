package inventory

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

type adjustInventoryRequest struct {
	Delta        *int32 `json:"delta"`
	SetOnHand    *int32 `json:"set_on_hand"`
	MovementType string `json:"movement_type"`
	Reason       string `json:"reason"`
}

func (h *Handler) ListAdminInventory(c *gin.Context) {
	items, err := h.service.ListAdminInventory(c.Request.Context())
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load inventory.")
		return
	}
	httpserver.WriteList(c, items, httpserver.Pagination{
		NextCursor: nil,
		HasMore:    false,
	})
}

func (h *Handler) AdjustVariantStock(c *gin.Context) {
	var req adjustInventoryRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	level, err := h.service.AdjustVariantStock(c.Request.Context(), AdjustInput{
		VariantID:    c.Param("variant_id"),
		Delta:        req.Delta,
		SetOnHand:    req.SetOnHand,
		MovementType: req.MovementType,
		Reason:       req.Reason,
	})
	if err != nil {
		var valErr *ValidationError
		if errors.As(err, &valErr) {
			httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Please check the inventory fields.", valErr.Fields)
			return
		}
		switch {
		case errors.Is(err, ErrVariantNotFound):
			httpserver.WriteError(c, http.StatusNotFound, "NOT_FOUND", "Product variant not found.")
		case errors.Is(err, ErrInsufficientStock):
			httpserver.WriteError(c, http.StatusUnprocessableEntity, "INSUFFICIENT_STOCK", "Stock cannot be reduced below reserved quantity.")
		case errors.Is(err, ErrZeroAdjustment):
			httpserver.WriteError(c, http.StatusUnprocessableEntity, "INVALID_ADJUSTMENT", "Adjustment delta must be non-zero.")
		default:
			httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to adjust inventory.")
		}
		return
	}

	c.JSON(http.StatusOK, level)
}
