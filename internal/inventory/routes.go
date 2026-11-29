package inventory

import "github.com/gin-gonic/gin"

type StaffAuthMiddleware interface {
	RequireStaff(requiredPerm string) gin.HandlerFunc
}

func RegisterRoutes(r *gin.Engine, h *Handler, auth StaffAuthMiddleware) {
	admin := r.Group("/api/v1/admin/inventory")
	admin.GET("", auth.RequireStaff("catalog.read"), h.ListAdminInventory)
	admin.PATCH("/:variant_id", auth.RequireStaff("catalog.write"), h.AdjustVariantStock)
}
