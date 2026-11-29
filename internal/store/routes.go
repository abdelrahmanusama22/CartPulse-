package store

import "github.com/gin-gonic/gin"

type StaffAuthMiddleware interface {
	RequireStaff(requiredPerm string) gin.HandlerFunc
}

func RegisterRoutes(r *gin.Engine, h *Handler, auth StaffAuthMiddleware) {
	r.GET("/api/v1/storefront/config", h.GetPublicConfig)

	if auth != nil {
		admin := r.Group("/api/v1/admin/settings")
		admin.GET("", auth.RequireStaff("settings.read"), h.GetAdminSettings)
		admin.PATCH("", auth.RequireStaff("settings.write"), h.UpdateAdminSettings)
	}
}
