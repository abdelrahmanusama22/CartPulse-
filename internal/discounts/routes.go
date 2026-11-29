package discounts

import "github.com/gin-gonic/gin"

type StaffAuthMiddleware interface {
	RequireStaff(requiredPerm string) gin.HandlerFunc
}

func RegisterRoutes(r *gin.Engine, h *Handler, auth StaffAuthMiddleware) {
	// Storefront discount validation
	r.POST("/api/v1/storefront/discounts/validate", h.ValidateStorefrontDiscount)

	if auth != nil {
		admin := r.Group("/api/v1/admin/discounts")
		admin.GET("", auth.RequireStaff("discounts.read"), h.ListAdminDiscounts)
		admin.POST("", auth.RequireStaff("discounts.write"), h.CreateAdminDiscount)
		admin.PATCH("/:id/status", auth.RequireStaff("discounts.write"), h.UpdateAdminDiscountStatus)
	}
}
