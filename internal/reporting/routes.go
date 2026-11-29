package reporting

import "github.com/gin-gonic/gin"

type StaffAuthMiddleware interface {
	RequireStaff(requiredPerm string) gin.HandlerFunc
}

func RegisterRoutes(r *gin.Engine, h *Handler, auth StaffAuthMiddleware) {
	if auth != nil {
		r.GET("/api/v1/admin/analytics/overview", auth.RequireStaff("analytics.read"), h.GetOverview)
	}
}
