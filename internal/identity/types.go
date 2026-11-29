package identity

import (
	"errors"
	"slices"
	"time"
)

const (
	ScopeCustomer = "customer"
	ScopeStaff    = "staff"

	CookieCustomerSession = "vayro_customer_session"
	CookieStaffSession    = "vayro_staff_session"
	CookieOAuthState      = "vayro_oauth_state"

	HeaderCSRFToken = "X-CSRF-Token"

	RoleOwner       = "owner"
	RoleManager     = "manager"
	RoleSupport     = "support"
	RoleFulfillment = "fulfillment"
)

var (
	ErrInvalidCredentials = errors.New("invalid email or password")
	ErrUseGoogleLogin     = errors.New("this account uses Google sign-in; please continue with Google")
	ErrUserNotFound       = errors.New("user not found")
	ErrEmailAlreadyTaken  = errors.New("an account with this email already exists")
	ErrUnauthorized       = errors.New("authentication required")
	ErrForbidden          = errors.New("insufficient permissions")
	ErrCSRFInvalid        = errors.New("invalid or missing CSRF token")
	ErrAccountInactive    = errors.New("account is not active")
	ErrNotStaff           = errors.New("staff access is required")
)

type ValidationError struct {
	Fields map[string]string
}

func (e *ValidationError) Error() string {
	return "validation failed"
}

type User struct {
	ID           string    `json:"id"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	FullName     string    `json:"full_name"`
	Status       string    `json:"status"`
	AuthProvider string    `json:"auth_provider"`
	GoogleSub    string    `json:"-"`
	AvatarURL    string    `json:"avatar_url,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type GoogleUserProfile struct {
	Sub       string
	Email     string
	FullName  string
	AvatarURL string
}

type StaffMembership struct {
	UserID      string    `json:"user_id"`
	Role        string    `json:"role"`
	Permissions []string  `json:"permissions"`
	IsActive    bool      `json:"is_active"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Session struct {
	ID        string    `json:"id"`
	UserID    string    `json:"user_id"`
	TokenHash string    `json:"-"`
	Scope     string    `json:"scope"`
	CSRFToken string    `json:"csrf_token"`
	ExpiresAt time.Time `json:"expires_at"`
	CreatedAt time.Time `json:"created_at"`
}

// Principal represents the authenticated actor attached to a Gin request context.
type Principal struct {
	User        User
	Scope       string
	SessionID   string
	CSRFToken   string
	StaffRole   string
	Permissions []string
}

func (p Principal) HasPermission(perm string) bool {
	if p.Scope != ScopeStaff {
		return false
	}
	if perm == "" || p.StaffRole == RoleOwner {
		return true
	}
	return slices.Contains(p.Permissions, perm)
}

type SessionMetadata struct {
	IPAddress string
	UserAgent string
}

type RegisterInput struct {
	Email    string
	Password string
	FullName string
}

type LoginInput struct {
	Email    string
	Password string
}

type CustomerAuthResult struct {
	User      User
	RawToken  string
	CSRFToken string
	ExpiresAt time.Time
}

type StaffAuthResult struct {
	User        User
	Role        string
	Permissions []string
	RawToken    string
	CSRFToken   string
	ExpiresAt   time.Time
}
