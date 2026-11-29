package identity

import (
	"context"
	"errors"
	"net/mail"
	"strings"
	"time"
)

const (
	customerSessionTTL = 7 * 24 * time.Hour
	staffSessionTTL    = 12 * time.Hour
)

type Service struct {
	repo Repository
}

func NewService(repo Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) RegisterCustomer(ctx context.Context, input RegisterInput, meta SessionMetadata) (CustomerAuthResult, error) {
	email, fullName, fields := validateRegistration(input)
	if len(fields) > 0 {
		return CustomerAuthResult{}, &ValidationError{Fields: fields}
	}

	passwordHash, err := HashPassword(input.Password)
	if err != nil {
		return CustomerAuthResult{}, err
	}

	user, err := s.repo.CreateUser(ctx, email, passwordHash, fullName)
	if err != nil {
		return CustomerAuthResult{}, err
	}

	rawToken, csrfToken, expiresAt, err := s.createScopedSession(ctx, user.ID, ScopeCustomer, meta, customerSessionTTL)
	if err != nil {
		return CustomerAuthResult{}, err
	}

	return CustomerAuthResult{
		User:      user,
		RawToken:  rawToken,
		CSRFToken: csrfToken,
		ExpiresAt: expiresAt,
	}, nil
}

func (s *Service) LoginCustomer(ctx context.Context, input LoginInput, meta SessionMetadata) (CustomerAuthResult, error) {
	email, fields := validateLogin(input)
	if len(fields) > 0 {
		return CustomerAuthResult{}, &ValidationError{Fields: fields}
	}

	user, err := s.authenticateCredentials(ctx, email, input.Password)
	if err != nil {
		return CustomerAuthResult{}, err
	}

	rawToken, csrfToken, expiresAt, err := s.createScopedSession(ctx, user.ID, ScopeCustomer, meta, customerSessionTTL)
	if err != nil {
		return CustomerAuthResult{}, err
	}

	return CustomerAuthResult{
		User:      user,
		RawToken:  rawToken,
		CSRFToken: csrfToken,
		ExpiresAt: expiresAt,
	}, nil
}

func (s *Service) LoginStaff(ctx context.Context, input LoginInput, meta SessionMetadata) (StaffAuthResult, error) {
	email, fields := validateLogin(input)
	if len(fields) > 0 {
		return StaffAuthResult{}, &ValidationError{Fields: fields}
	}

	user, err := s.authenticateCredentials(ctx, email, input.Password)
	if err != nil {
		return StaffAuthResult{}, err
	}

	membership, err := s.repo.GetStaffMembershipByUserID(ctx, user.ID)
	if err != nil {
		return StaffAuthResult{}, err
	}
	if !membership.IsActive {
		return StaffAuthResult{}, ErrNotStaff
	}

	rawToken, csrfToken, expiresAt, err := s.createScopedSession(ctx, user.ID, ScopeStaff, meta, staffSessionTTL)
	if err != nil {
		return StaffAuthResult{}, err
	}

	return StaffAuthResult{
		User:        user,
		Role:        membership.Role,
		Permissions: membership.Permissions,
		RawToken:    rawToken,
		CSRFToken:   csrfToken,
		ExpiresAt:   expiresAt,
	}, nil
}

func (s *Service) AuthenticateCustomer(ctx context.Context, rawToken string) (Principal, error) {
	if strings.TrimSpace(rawToken) == "" {
		return Principal{}, ErrUnauthorized
	}

	sess, user, err := s.repo.GetActiveSessionWithUser(ctx, HashToken(rawToken), ScopeCustomer)
	if err != nil {
		return Principal{}, ErrUnauthorized
	}
	if user.Status != "active" {
		return Principal{}, ErrAccountInactive
	}

	return Principal{
		User:      user,
		Scope:     ScopeCustomer,
		SessionID: sess.ID,
		CSRFToken: sess.CSRFToken,
	}, nil
}

func (s *Service) AuthenticateStaff(ctx context.Context, rawToken string) (Principal, error) {
	if strings.TrimSpace(rawToken) == "" {
		return Principal{}, ErrUnauthorized
	}

	sess, user, err := s.repo.GetActiveSessionWithUser(ctx, HashToken(rawToken), ScopeStaff)
	if err != nil {
		return Principal{}, ErrUnauthorized
	}
	if user.Status != "active" {
		return Principal{}, ErrAccountInactive
	}

	membership, err := s.repo.GetStaffMembershipByUserID(ctx, user.ID)
	if err != nil || !membership.IsActive {
		return Principal{}, ErrForbidden
	}

	return Principal{
		User:        user,
		Scope:       ScopeStaff,
		SessionID:   sess.ID,
		CSRFToken:   sess.CSRFToken,
		StaffRole:   membership.Role,
		Permissions: membership.Permissions,
	}, nil
}

func (s *Service) Logout(ctx context.Context, rawToken, scope string) error {
	if strings.TrimSpace(rawToken) == "" {
		return nil
	}
	return s.repo.RevokeSession(ctx, HashToken(rawToken), scope)
}

func (s *Service) AuthenticateWithGoogle(ctx context.Context, profile GoogleUserProfile, meta SessionMetadata) (CustomerAuthResult, error) {
	sub := strings.TrimSpace(profile.Sub)
	email := normalizeEmail(profile.Email)
	fullName := strings.TrimSpace(profile.FullName)
	avatarURL := strings.TrimSpace(profile.AvatarURL)

	if sub == "" || !isValidEmail(email) {
		return CustomerAuthResult{}, ErrInvalidCredentials
	}
	if fullName == "" {
		if at := strings.IndexByte(email, '@'); at > 0 {
			fullName = email[:at]
		} else {
			fullName = "Vayro Customer"
		}
	}

	user, err := s.repo.GetUserByGoogleSub(ctx, sub)
	if err != nil {
		if !errors.Is(err, ErrUserNotFound) {
			return CustomerAuthResult{}, err
		}

		// Check if an account already exists with the same verified Google email.
		existing, emailErr := s.repo.GetUserByEmail(ctx, email)
		switch {
		case emailErr == nil:
			if existing.Status != "active" {
				return CustomerAuthResult{}, ErrAccountInactive
			}
			linked, linkErr := s.repo.LinkGoogleAccount(ctx, existing.ID, sub, avatarURL)
			if linkErr != nil {
				return CustomerAuthResult{}, linkErr
			}
			user = linked
		case errors.Is(emailErr, ErrInvalidCredentials) || errors.Is(emailErr, ErrUserNotFound):
			created, createErr := s.repo.CreateGoogleUser(ctx, email, fullName, sub, avatarURL)
			if createErr != nil {
				return CustomerAuthResult{}, createErr
			}
			user = created
		default:
			return CustomerAuthResult{}, emailErr
		}
	}

	if user.Status != "active" {
		return CustomerAuthResult{}, ErrAccountInactive
	}

	rawToken, csrfToken, expiresAt, err := s.createScopedSession(ctx, user.ID, ScopeCustomer, meta, customerSessionTTL)
	if err != nil {
		return CustomerAuthResult{}, err
	}

	return CustomerAuthResult{
		User:      user,
		RawToken:  rawToken,
		CSRFToken: csrfToken,
		ExpiresAt: expiresAt,
	}, nil
}

func (s *Service) authenticateCredentials(ctx context.Context, email, password string) (User, error) {
	user, err := s.repo.GetUserByEmail(ctx, email)
	if err != nil {
		return User{}, ErrInvalidCredentials
	}

	if strings.TrimSpace(user.PasswordHash) == "" {
		return User{}, ErrUseGoogleLogin
	}

	ok, err := VerifyPassword(password, user.PasswordHash)
	if err != nil || !ok {
		return User{}, ErrInvalidCredentials
	}

	if user.Status != "active" {
		return User{}, ErrAccountInactive
	}
	return user, nil
}

func (s *Service) createScopedSession(
	ctx context.Context,
	userID, scope string,
	meta SessionMetadata,
	ttl time.Duration,
) (rawToken string, csrfToken string, expiresAt time.Time, err error) {
	rawToken, tokenHash, err := GenerateOpaqueToken()
	if err != nil {
		return "", "", time.Time{}, err
	}
	csrfToken, err = GenerateCSRFToken()
	if err != nil {
		return "", "", time.Time{}, err
	}

	expiresAt = time.Now().UTC().Add(ttl)
	if _, err := s.repo.CreateSession(ctx, userID, tokenHash, scope, csrfToken, meta, expiresAt); err != nil {
		return "", "", time.Time{}, err
	}
	return rawToken, csrfToken, expiresAt, nil
}

func validateRegistration(input RegisterInput) (string, string, map[string]string) {
	fields := make(map[string]string)

	fullName := strings.TrimSpace(input.FullName)
	if len(fullName) < 2 {
		fields["full_name"] = "Full name must be at least 2 characters."
	} else if len(fullName) > 120 {
		fields["full_name"] = "Full name must be 120 characters or fewer."
	}

	email := normalizeEmail(input.Email)
	if !isValidEmail(email) {
		fields["email"] = "Enter a valid email address."
	}

	if len(input.Password) < 8 {
		fields["password"] = "Password must be at least 8 characters."
	} else if len(input.Password) > 128 {
		fields["password"] = "Password must be 128 characters or fewer."
	}

	return email, fullName, fields
}

func validateLogin(input LoginInput) (string, map[string]string) {
	fields := make(map[string]string)

	email := normalizeEmail(input.Email)
	if !isValidEmail(email) {
		fields["email"] = "Enter a valid email address."
	}
	if input.Password == "" {
		fields["password"] = "Password is required."
	}
	return email, fields
}

func normalizeEmail(raw string) string {
	return strings.ToLower(strings.TrimSpace(raw))
}

func isValidEmail(email string) bool {
	if email == "" || len(email) > 254 || strings.ContainsAny(email, " \t\r\n") {
		return false
	}
	parsed, err := mail.ParseAddress(email)
	return err == nil && parsed.Address == email && strings.Contains(email, ".")
}
