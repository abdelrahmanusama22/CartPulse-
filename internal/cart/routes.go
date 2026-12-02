package cart

import "github.com/gin-gonic/gin"

type OptionalCustomerMiddleware interface {
	OptionalCustomer() gin.HandlerFunc
}

func RegisterRoutes(r *gin.Engine, h *Handler, auth OptionalCustomerMiddleware) {
	g := r.Group("/api/v1/storefront/cart")
	if auth != nil {
		g.Use(auth.OptionalCustomer())
	}
	g.GET("", h.GetCart)
	g.POST("/items", h.AddItem)
	g.PATCH("/items/:item_id", h.UpdateItem)
	g.DELETE("/items/:item_id", h.RemoveItem)
}
