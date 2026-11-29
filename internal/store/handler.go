package store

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

type updateSettingsRequest struct {
	StoreName                  string `json:"store_name"`
	ContactEmail               string `json:"contact_email"`
	Currency                   string `json:"currency"`
	Timezone                   string `json:"timezone"`
	StandardShippingMinor      int64  `json:"standard_shipping_minor"`
	FreeShippingThresholdMinor int64  `json:"free_shipping_threshold_minor"`
	LowStockThreshold          int32  `json:"low_stock_threshold"`
	CodEnabled                 bool   `json:"cod_enabled"`
	NotificationsEnabled       bool   `json:"notifications_enabled"`
}

func (h *Handler) GetPublicConfig(c *gin.Context) {
	cfg, err := h.service.GetPublicConfig(c.Request.Context())
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load storefront configuration.")
		return
	}
	c.JSON(http.StatusOK, cfg)
}

func (h *Handler) GetAdminSettings(c *gin.Context) {
	settings, err := h.service.GetSettings(c.Request.Context())
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load store settings.")
		return
	}
	c.JSON(http.StatusOK, settings)
}

func (h *Handler) UpdateAdminSettings(c *gin.Context) {
	var req updateSettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	updated, err := h.service.UpdateSettings(c.Request.Context(), UpdateSettingsInput{
		StoreName:                  req.StoreName,
		ContactEmail:               req.ContactEmail,
		Currency:                   req.Currency,
		Timezone:                   req.Timezone,
		StandardShippingMinor:      req.StandardShippingMinor,
		FreeShippingThresholdMinor: req.FreeShippingThresholdMinor,
		LowStockThreshold:          req.LowStockThreshold,
		CodEnabled:                 req.CodEnabled,
		NotificationsEnabled:       req.NotificationsEnabled,
	})
	if err != nil {
		var valErr *ValidationError
		if errors.As(err, &valErr) {
			httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Please check the store settings fields.", valErr.Fields)
			return
		}
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to save store settings.")
		return
	}

	c.JSON(http.StatusOK, updated)
}
