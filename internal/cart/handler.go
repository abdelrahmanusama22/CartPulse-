package cart

import (
	"context"
	"errors"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"vayro/backend/internal/identity"
	httpserver "vayro/backend/internal/platform/http"
)

type CustomerAuthenticator interface {
	AuthenticateCustomer(ctx context.Context, rawToken string) (identity.Principal, error)
}

type Handler struct {
	service       *Service
	customerAuth  CustomerAuthenticator
	secureCookies bool
}

func NewHandler(service *Service, customerAuth CustomerAuthenticator, secureCookies bool) *Handler {
	return &Handler{
		service:       service,
		customerAuth:  customerAuth,
		secureCookies: secureCookies,
	}
}

type addCartItemRequest struct {
	VariantID string `json:"variant_id"`
	Quantity  int32  `json:"quantity"`
}

type updateCartItemRequest struct {
	Quantity int32 `json:"quantity"`
}

func (h *Handler) GetCart(c *gin.Context) {
	res, err := h.service.GetCart(c.Request.Context(), h.resolveOwner(c))
	if err != nil {
		writeCartError(c, err)
		return
	}
	h.applyCookies(c, res)
	c.JSON(http.StatusOK, res.Cart)
}

func (h *Handler) AddItem(c *gin.Context) {
	var req addCartItemRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}
	res, err := h.service.AddItem(c.Request.Context(), h.resolveOwner(c), req.VariantID, req.Quantity)
	if err != nil {
		writeCartError(c, err)
		return
	}
	h.applyCookies(c, res)
	c.JSON(http.StatusOK, res.Cart)
}

func (h *Handler) UpdateItem(c *gin.Context) {
	var req updateCartItemRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}
	res, err := h.service.UpdateItem(c.Request.Context(), h.resolveOwner(c), c.Param("item_id"), req.Quantity)
	if err != nil {
		writeCartError(c, err)
		return
	}
	h.applyCookies(c, res)
	c.JSON(http.StatusOK, res.Cart)
}

func (h *Handler) RemoveItem(c *gin.Context) {
	res, err := h.service.RemoveItem(c.Request.Context(), h.resolveOwner(c), c.Param("item_id"))
	if err != nil {
		writeCartError(c, err)
		return
	}
	h.applyCookies(c, res)
	c.JSON(http.StatusOK, res.Cart)
}

func (h *Handler) resolveOwner(c *gin.Context) Owner {
	var owner Owner
	if guestToken, err := c.Cookie(CookieGuestCart); err == nil {
		owner.GuestToken = guestToken
	}
	// Prefer Principal already populated by identity.OptionalCustomer() middleware.
	if principal, ok := identity.PrincipalFromContext(c); ok && principal.Scope == identity.ScopeCustomer {
		owner.UserID = principal.User.ID
		return owner
	}
	if h.customerAuth != nil {
		if rawSess, err := c.Cookie(identity.CookieCustomerSession); err == nil && rawSess != "" {
			if p, err := h.customerAuth.AuthenticateCustomer(c.Request.Context(), rawSess); err == nil {
				owner.UserID = p.User.ID
			}
		}
	}
	return owner
}

func (h *Handler) applyCookies(c *gin.Context, res CartResult) {
	if res.ClearGuestCookie {
		http.SetCookie(c.Writer, &http.Cookie{
			Name:     CookieGuestCart,
			Value:    "",
			Path:     "/",
			MaxAge:   -1,
			Expires:  time.Unix(0, 0).UTC(),
			HttpOnly: true,
			Secure:   h.secureCookies,
			SameSite: http.SameSiteLaxMode,
		})
	} else if res.NewGuestToken != "" {
		expiresAt := time.Now().UTC().Add(30 * 24 * time.Hour)
		http.SetCookie(c.Writer, &http.Cookie{
			Name:     CookieGuestCart,
			Value:    res.NewGuestToken,
			Path:     "/",
			MaxAge:   int((30 * 24 * time.Hour).Seconds()),
			Expires:  expiresAt,
			HttpOnly: true,
			Secure:   h.secureCookies,
			SameSite: http.SameSiteLaxMode,
		})
	}
}

func writeCartError(c *gin.Context, err error) {
	var valErr *ValidationError
	if errors.As(err, &valErr) {
		httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Please check your bag item.", valErr.Fields)
		return
	}
	switch {
	case errors.Is(err, ErrVariantNotFound), errors.Is(err, ErrItemNotFound):
		httpserver.WriteError(c, http.StatusNotFound, "NOT_FOUND", "Item not found.")
	case errors.Is(err, ErrInsufficientStock):
		httpserver.WriteError(c, http.StatusConflict, "INSUFFICIENT_STOCK", "Requested quantity exceeds available stock.")
	default:
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Cart request failed.")
	}
}
