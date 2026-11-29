package cart

import "github.com/gin-gonic/gin"

func RegisterRoutes(r *gin.Engine, h *Handler) {
	g := r.Group("/api/v1/storefront/cart")
	g.GET("", h.GetCart)
	g.POST("/items", h.AddItem)
	g.PATCH("/items/:item_id", h.UpdateItem)
	g.DELETE("/items/:item_id", h.RemoveItem)
}
