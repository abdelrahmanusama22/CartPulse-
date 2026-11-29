package identity

import "github.com/gin-gonic/gin"

func RegisterRoutes(r *gin.Engine, h *Handler, s *Service) {
	auth := r.Group("/api/v1/auth")
	auth.POST("/register", h.RegisterCustomer)
	auth.POST("/login", h.LoginCustomer)
	auth.GET("/google/login", h.GoogleLogin)
	auth.GET("/google/callback", h.GoogleCallback)

	authProtected := auth.Group("")
	authProtected.Use(s.RequireCustomer())
	authProtected.POST("/logout", h.LogoutCustomer)
	authProtected.GET("/me", h.CustomerMe)

	adminAuth := r.Group("/api/v1/admin/auth")
	adminAuth.POST("/login", h.LoginStaff)
	adminAuth.POST("/logout", s.RequireStaff(""), h.LogoutStaff)

	admin := r.Group("/api/v1/admin")
	admin.Use(s.RequireStaff(""))
	admin.GET("/me", h.StaffMe)
}
