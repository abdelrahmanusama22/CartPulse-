package ledger

import "github.com/gin-gonic/gin"

type StaffAuthMiddleware interface {
	RequireStaff(requiredPerm string) gin.HandlerFunc
}

func RegisterRoutes(r *gin.Engine, h *Handler, auth StaffAuthMiddleware) {
	if auth == nil {
		return
	}
	r.GET("/api/v1/admin/orders/:id/verify", auth.RequireStaff("orders.read"), h.VerifyOrder)
	r.GET("/api/v1/admin/ledger/verify", auth.RequireStaff("orders.read"), h.VerifyChain)
}
