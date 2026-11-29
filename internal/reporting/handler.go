package reporting

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	httpserver "vayro/backend/internal/platform/http"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) GetOverview(c *gin.Context) {
	days, _ := strconv.Atoi(c.DefaultQuery("days", "30"))
	report, err := h.service.GetOverview(c.Request.Context(), days)
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load analytics overview.")
		return
	}
	c.JSON(http.StatusOK, report)
}
