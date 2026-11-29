package checkout

import "github.com/gin-gonic/gin"

func RegisterRoutes(r *gin.Engine, h *Handler) {
	r.POST("/api/v1/storefront/checkouts", h.PlaceOrder)
}
