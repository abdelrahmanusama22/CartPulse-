package orders

import "github.com/gin-gonic/gin"

type AuthMiddleware interface {
	RequireCustomer() gin.HandlerFunc
	RequireStaff(requiredPerm string) gin.HandlerFunc
}

func RegisterRoutes(r *gin.Engine, h *Handler, auth AuthMiddleware) {
	// Storefront order confirmation receipt
	r.GET("/api/v1/storefront/orders/:order_number", h.GetStorefrontOrder)

	if auth != nil {
		// Authenticated customer order history
		account := r.Group("/api/v1/account")
		account.Use(auth.RequireCustomer())
		account.GET("/orders", h.ListAccountOrders)

		// Staff admin orders management
		admin := r.Group("/api/v1/admin/orders")
		admin.GET("", auth.RequireStaff("orders.read"), h.ListAdminOrders)
		admin.GET("/:id", auth.RequireStaff("orders.read"), h.GetAdminOrder)
		admin.PATCH("/:id/status", auth.RequireStaff("orders.write"), h.UpdateAdminOrderStatus)
	}
}
