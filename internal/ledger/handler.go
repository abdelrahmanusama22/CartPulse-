package ledger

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

func (h *Handler) VerifyOrder(c *gin.Context) {
	res, err := h.service.VerifyOrder(c.Request.Context(), c.Param("id"))
	if errors.Is(err, ErrOrderNotFound) {
		httpserver.WriteError(c, http.StatusNotFound, "NOT_FOUND", "Order not found.")
		return
	}
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to verify order integrity.")
		return
	}
	c.JSON(http.StatusOK, res)
}

func (h *Handler) VerifyChain(c *gin.Context) {
	res, err := h.service.VerifyChain(c.Request.Context())
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to verify order ledger chain.")
		return
	}
	c.JSON(http.StatusOK, res)
}
