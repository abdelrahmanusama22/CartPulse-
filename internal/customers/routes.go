package customers

import "github.com/gin-gonic/gin"

type StaffAuthMiddleware interface {
	RequireStaff(requiredPerm string) gin.HandlerFunc
}

func RegisterRoutes(r *gin.Engine, h *Handler, auth StaffAuthMiddleware) {
	if auth != nil {
		r.GET("/api/v1/admin/customers", auth.RequireStaff("customers.read"), h.ListAdminCustomers)
	}
}
