package catalog

import "github.com/gin-gonic/gin"

type StaffAuthMiddleware interface {
	RequireStaff(requiredPerm string) gin.HandlerFunc
}

func RegisterRoutes(r *gin.Engine, h *Handler, auth StaffAuthMiddleware) {
	// Public Storefront Catalog
	products := r.Group("/api/v1/storefront/products")
	products.GET("", h.ListActiveProducts)
	products.GET("/:slug", h.GetProductBySlug)

	// Protected Admin Catalog
	if auth != nil {
		admin := r.Group("/api/v1/admin")
		admin.GET("/categories", auth.RequireStaff("catalog.read"), h.ListAdminCategories)
		admin.GET("/collections", auth.RequireStaff("catalog.read"), h.ListAdminCollections)
		admin.GET("/products", auth.RequireStaff("catalog.read"), h.ListAdminProducts)
		admin.POST("/products", auth.RequireStaff("catalog.write"), h.CreateAdminProduct)
		admin.PATCH("/products/:id", auth.RequireStaff("catalog.write"), h.UpdateAdminProduct)
		admin.DELETE("/products/:id", auth.RequireStaff("catalog.write"), h.ArchiveAdminProduct)
	}
}
