package identity

import (
	"context"
	"errors"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	httpserver "vayro/backend/internal/platform/http"
)

const cookieGuestCart = "vayro_guest_cart"

type CartMerger interface {
	MergeGuestCartToUser(ctx context.Context, guestToken, userID string) error
}

type Handler struct {
	service       *Service
	secureCookies bool
	googleOAuth   GoogleOAuthConfig
	cartMerger    CartMerger
}

func NewHandler(service *Service, secureCookies bool) *Handler {
	return &Handler{
		service:       service,
		secureCookies: secureCookies,
	}
}

func (h *Handler) WithGoogleOAuth(cfg GoogleOAuthConfig) *Handler {
	h.googleOAuth = cfg
	return h
}

func (h *Handler) WithCartMerger(merger CartMerger) *Handler {
	h.cartMerger = merger
	return h
}

func (h *Handler) mergeGuestCart(c *gin.Context, userID string) {
	guestToken, err := c.Cookie(cookieGuestCart)
	if err != nil || guestToken == "" {
		return
	}
	if h.cartMerger != nil {
		_ = h.cartMerger.MergeGuestCartToUser(c.Request.Context(), guestToken, userID)
	}
	h.clearSessionCookie(c, cookieGuestCart)
}

type registerRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	FullName string `json:"full_name"`
}

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type userResponse struct {
	ID           string    `json:"id"`
	Email        string    `json:"email"`
	FullName     string    `json:"full_name"`
	Status       string    `json:"status"`
	AuthProvider string    `json:"auth_provider,omitempty"`
	AvatarURL    string    `json:"avatar_url,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
}

type customerAuthResponse struct {
	User      userResponse `json:"user"`
	CSRFToken string       `json:"csrf_token"`
}

type staffAuthResponse struct {
	User        userResponse `json:"user"`
	Role        string       `json:"role"`
	Permissions []string     `json:"permissions"`
	CSRFToken   string       `json:"csrf_token"`
}

func (h *Handler) RegisterCustomer(c *gin.Context) {
	var req registerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	res, err := h.service.RegisterCustomer(c.Request.Context(), RegisterInput{
		Email:    req.Email,
		Password: req.Password,
		FullName: req.FullName,
	}, requestMetadata(c))
	if err != nil {
		h.writeAuthError(c, err)
		return
	}

	h.mergeGuestCart(c, res.User.ID)
	h.setSessionCookie(c, CookieCustomerSession, res.RawToken, res.ExpiresAt)
	c.JSON(http.StatusCreated, customerAuthResponse{
		User:      toUserResponse(res.User),
		CSRFToken: res.CSRFToken,
	})
}

func (h *Handler) LoginCustomer(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	res, err := h.service.LoginCustomer(c.Request.Context(), LoginInput{
		Email:    req.Email,
		Password: req.Password,
	}, requestMetadata(c))
	if err != nil {
		h.writeAuthError(c, err)
		return
	}

	h.mergeGuestCart(c, res.User.ID)
	h.setSessionCookie(c, CookieCustomerSession, res.RawToken, res.ExpiresAt)
	c.JSON(http.StatusOK, customerAuthResponse{
		User:      toUserResponse(res.User),
		CSRFToken: res.CSRFToken,
	})
}

func (h *Handler) LogoutCustomer(c *gin.Context) {
	if rawToken, err := c.Cookie(CookieCustomerSession); err == nil && rawToken != "" {
		if err := h.service.Logout(c.Request.Context(), rawToken, ScopeCustomer); err != nil {
			httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to revoke session.")
			return
		}
	}
	// Revoke only the auth session and clear any guest cookie; NEVER mutate or delete the customer's persisted DB cart.
	h.clearSessionCookie(c, CookieCustomerSession)
	h.clearSessionCookie(c, cookieGuestCart)
	c.Status(http.StatusNoContent)
}

func (h *Handler) CustomerMe(c *gin.Context) {
	principal, ok := PrincipalFromContext(c)
	if !ok {
		httpserver.WriteError(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.")
		return
	}

	c.JSON(http.StatusOK, customerAuthResponse{
		User:      toUserResponse(principal.User),
		CSRFToken: principal.CSRFToken,
	})
}

func (h *Handler) LoginStaff(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	res, err := h.service.LoginStaff(c.Request.Context(), LoginInput{
		Email:    req.Email,
		Password: req.Password,
	}, requestMetadata(c))
	if err != nil {
		h.writeAuthError(c, err)
		return
	}

	h.setSessionCookie(c, CookieStaffSession, res.RawToken, res.ExpiresAt)
	c.JSON(http.StatusOK, staffAuthResponse{
		User:        toUserResponse(res.User),
		Role:        res.Role,
		Permissions: res.Permissions,
		CSRFToken:   res.CSRFToken,
	})
}

func (h *Handler) LogoutStaff(c *gin.Context) {
	if rawToken, err := c.Cookie(CookieStaffSession); err == nil && rawToken != "" {
		if err := h.service.Logout(c.Request.Context(), rawToken, ScopeStaff); err != nil {
			httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to revoke staff session.")
			return
		}
	}
	h.clearSessionCookie(c, CookieStaffSession)
	c.Status(http.StatusNoContent)
}

func (h *Handler) StaffMe(c *gin.Context) {
	principal, ok := PrincipalFromContext(c)
	if !ok {
		httpserver.WriteError(c, http.StatusUnauthorized, "UNAUTHORIZED", "Staff authentication required.")
		return
	}

	perms := principal.Permissions
	if perms == nil {
		perms = []string{}
	}

	c.JSON(http.StatusOK, staffAuthResponse{
		User:        toUserResponse(principal.User),
		Role:        principal.StaffRole,
		Permissions: perms,
		CSRFToken:   principal.CSRFToken,
	})
}

func (h *Handler) writeAuthError(c *gin.Context, err error) {
	var valErr *ValidationError
	if errors.As(err, &valErr) {
		httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Please check the highlighted fields.", valErr.Fields)
		return
	}
	switch {
	case errors.Is(err, ErrEmailAlreadyTaken):
		httpserver.WriteFieldError(c, http.StatusConflict, "EMAIL_ALREADY_EXISTS", "An account with this email already exists.", map[string]string{
			"email": "This email address is already registered.",
		})
	case errors.Is(err, ErrUseGoogleLogin):
		httpserver.WriteError(c, http.StatusBadRequest, "USE_GOOGLE_LOGIN", "This account uses Google sign-in. Please continue with Google.")
	case errors.Is(err, ErrInvalidCredentials):
		httpserver.WriteError(c, http.StatusUnauthorized, "INVALID_CREDENTIALS", "Invalid email or password.")
	case errors.Is(err, ErrNotStaff):
		httpserver.WriteError(c, http.StatusForbidden, "STAFF_REQUIRED", "This account does not have active staff access.")
	case errors.Is(err, ErrAccountInactive):
		httpserver.WriteError(c, http.StatusForbidden, "ACCOUNT_INACTIVE", "This account is currently inactive.")
	default:
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Authentication request failed.")
	}
}

func (h *Handler) setSessionCookie(c *gin.Context, name, token string, expiresAt time.Time) {
	maxAge := int(time.Until(expiresAt).Seconds())
	if maxAge < 0 {
		maxAge = 0
	}
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     name,
		Value:    token,
		Path:     "/",
		MaxAge:   maxAge,
		Expires:  expiresAt,
		HttpOnly: true,
		Secure:   h.secureCookies,
		SameSite: http.SameSiteLaxMode,
	})
}

func (h *Handler) clearSessionCookie(c *gin.Context, name string) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     name,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		Expires:  time.Unix(0, 0).UTC(),
		HttpOnly: true,
		Secure:   h.secureCookies,
		SameSite: http.SameSiteLaxMode,
	})
}

func requestMetadata(c *gin.Context) SessionMetadata {
	return SessionMetadata{
		IPAddress: c.ClientIP(),
		UserAgent: c.Request.UserAgent(),
	}
}

func toUserResponse(u User) userResponse {
	return userResponse{
		ID:           u.ID,
		Email:        u.Email,
		FullName:     u.FullName,
		Status:       u.Status,
		AuthProvider: u.AuthProvider,
		AvatarURL:    u.AvatarURL,
		CreatedAt:    u.CreatedAt,
	}
}
