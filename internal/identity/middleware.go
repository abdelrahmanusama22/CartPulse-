package identity

import (
	"crypto/subtle"
	"net/http"

	"github.com/gin-gonic/gin"

	httpserver "vayro/backend/internal/platform/http"
)

const contextPrincipalKey = "identity.principal"

// PrincipalFromContext extracts the authenticated Principal stored by RequireCustomer or RequireStaff.
func PrincipalFromContext(c *gin.Context) (Principal, bool) {
	val, ok := c.Get(contextPrincipalKey)
	if !ok {
		return Principal{}, false
	}
	p, ok := val.(Principal)
	return p, ok
}

// OptionalCustomer attaches the authenticated customer Principal to the Gin context
// when a valid vayro_customer_session cookie is present, and allows anonymous guests
// to proceed when no valid session exists. If an authenticated caller sends a mismatched
// X-CSRF-Token header on a mutating request, it rejects the request with 403 CSRF_INVALID.
func (s *Service) OptionalCustomer() gin.HandlerFunc {
	return func(c *gin.Context) {
		rawToken, err := c.Cookie(CookieCustomerSession)
		if err == nil && rawToken != "" {
			if principal, authErr := s.AuthenticateCustomer(c.Request.Context(), rawToken); authErr == nil {
				if isMutatingMethod(c.Request.Method) {
					if provided := c.GetHeader(HeaderCSRFToken); provided != "" && !verifyCSRFToken(provided, principal.CSRFToken) {
						httpserver.WriteError(c, http.StatusForbidden, "CSRF_INVALID", "Invalid CSRF token.")
						return
					}
				}
				c.Set(contextPrincipalKey, principal)
			}
		}
		c.Next()
	}
}

// RequireCustomer enforces a valid customer session cookie and validates X-CSRF-Token on mutating requests.
func (s *Service) RequireCustomer() gin.HandlerFunc {
	return func(c *gin.Context) {
		rawToken, err := c.Cookie(CookieCustomerSession)
		if err != nil || rawToken == "" {
			httpserver.WriteError(c, http.StatusUnauthorized, "UNAUTHORIZED", "Customer authentication required.")
			return
		}

		principal, err := s.AuthenticateCustomer(c.Request.Context(), rawToken)
		if err != nil {
			httpserver.WriteError(c, http.StatusUnauthorized, "UNAUTHORIZED", "Session is invalid or expired.")
			return
		}

		if isMutatingMethod(c.Request.Method) && !verifyCSRFToken(c.GetHeader(HeaderCSRFToken), principal.CSRFToken) {
			httpserver.WriteError(c, http.StatusForbidden, "CSRF_INVALID", "Invalid or missing CSRF token.")
			return
		}

		c.Set(contextPrincipalKey, principal)
		c.Next()
	}
}

// RequireStaff enforces an active staff session cookie, checks requiredPerm (if non-empty),
// and validates X-CSRF-Token on mutating requests.
func (s *Service) RequireStaff(requiredPerm string) gin.HandlerFunc {
	return func(c *gin.Context) {
		rawToken, err := c.Cookie(CookieStaffSession)
		if err != nil || rawToken == "" {
			httpserver.WriteError(c, http.StatusUnauthorized, "UNAUTHORIZED", "Staff authentication required.")
			return
		}

		principal, err := s.AuthenticateStaff(c.Request.Context(), rawToken)
		if err != nil {
			httpserver.WriteError(c, http.StatusUnauthorized, "UNAUTHORIZED", "Staff session is invalid or expired.")
			return
		}

		if isMutatingMethod(c.Request.Method) && !verifyCSRFToken(c.GetHeader(HeaderCSRFToken), principal.CSRFToken) {
			httpserver.WriteError(c, http.StatusForbidden, "CSRF_INVALID", "Invalid or missing CSRF token.")
			return
		}

		if requiredPerm != "" && !principal.HasPermission(requiredPerm) {
			httpserver.WriteError(c, http.StatusForbidden, "FORBIDDEN", "You do not have permission to perform this action.")
			return
		}

		c.Set(contextPrincipalKey, principal)
		c.Next()
	}
}

func isMutatingMethod(method string) bool {
	switch method {
	case http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete:
		return true
	default:
		return false
	}
}

func verifyCSRFToken(provided, expected string) bool {
	if provided == "" || expected == "" {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(provided), []byte(expected)) == 1
}
