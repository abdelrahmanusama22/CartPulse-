package identity

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	httpserver "vayro/backend/internal/platform/http"
)

type memoryRepo struct {
	usersByEmail     map[string]User
	usersByID        map[string]User
	usersByGoogleSub map[string]User
	staffByUser      map[string]StaffMembership
	sessions         map[string]Session
	nextID           int
}

func newMemoryRepo() *memoryRepo {
	return &memoryRepo{
		usersByEmail:     make(map[string]User),
		usersByID:        make(map[string]User),
		usersByGoogleSub: make(map[string]User),
		staffByUser:      make(map[string]StaffMembership),
		sessions:         make(map[string]Session),
	}
}

func (m *memoryRepo) CreateUser(_ context.Context, email, passwordHash, fullName string) (User, error) {
	if _, exists := m.usersByEmail[email]; exists {
		return User{}, ErrEmailAlreadyTaken
	}
	m.nextID++
	now := time.Now().UTC()
	u := User{
		ID:           fmt.Sprintf("00000000-0000-0000-0000-%012d", m.nextID),
		Email:        email,
		PasswordHash: passwordHash,
		FullName:     fullName,
		Status:       "active",
		AuthProvider: "local",
		CreatedAt:    now,
		UpdatedAt:    now,
	}
	m.usersByEmail[email] = u
	m.usersByID[u.ID] = u
	return u, nil
}

func (m *memoryRepo) CreateGoogleUser(_ context.Context, email, fullName, googleSub, avatarURL string) (User, error) {
	if _, exists := m.usersByEmail[email]; exists {
		return User{}, ErrEmailAlreadyTaken
	}
	m.nextID++
	now := time.Now().UTC()
	u := User{
		ID:           fmt.Sprintf("00000000-0000-0000-0000-%012d", m.nextID),
		Email:        email,
		PasswordHash: "",
		FullName:     fullName,
		Status:       "active",
		AuthProvider: "google",
		GoogleSub:    googleSub,
		AvatarURL:    avatarURL,
		CreatedAt:    now,
		UpdatedAt:    now,
	}
	m.usersByEmail[email] = u
	m.usersByID[u.ID] = u
	if googleSub != "" {
		m.usersByGoogleSub[googleSub] = u
	}
	return u, nil
}

func (m *memoryRepo) GetUserByEmail(_ context.Context, email string) (User, error) {
	u, ok := m.usersByEmail[email]
	if !ok {
		return User{}, ErrInvalidCredentials
	}
	return u, nil
}

func (m *memoryRepo) GetUserByGoogleSub(_ context.Context, googleSub string) (User, error) {
	u, ok := m.usersByGoogleSub[googleSub]
	if !ok {
		return User{}, ErrUserNotFound
	}
	return u, nil
}

func (m *memoryRepo) LinkGoogleAccount(_ context.Context, userID, googleSub, avatarURL string) (User, error) {
	u, ok := m.usersByID[userID]
	if !ok {
		return User{}, ErrUserNotFound
	}
	u.GoogleSub = googleSub
	if avatarURL != "" {
		u.AvatarURL = avatarURL
	}
	u.UpdatedAt = time.Now().UTC()
	m.usersByID[userID] = u
	m.usersByEmail[u.Email] = u
	if googleSub != "" {
		m.usersByGoogleSub[googleSub] = u
	}
	return u, nil
}

func (m *memoryRepo) GetStaffMembershipByUserID(_ context.Context, userID string) (StaffMembership, error) {
	sm, ok := m.staffByUser[userID]
	if !ok {
		return StaffMembership{}, ErrNotStaff
	}
	return sm, nil
}

func (m *memoryRepo) CreateSession(_ context.Context, userID, tokenHash, scope, csrfToken string, _ SessionMetadata, expiresAt time.Time) (Session, error) {
	m.nextID++
	s := Session{
		ID:        fmt.Sprintf("11111111-0000-0000-0000-%012d", m.nextID),
		UserID:    userID,
		TokenHash: tokenHash,
		Scope:     scope,
		CSRFToken: csrfToken,
		ExpiresAt: expiresAt,
		CreatedAt: time.Now().UTC(),
	}
	m.sessions[tokenHash] = s
	return s, nil
}

func (m *memoryRepo) GetActiveSessionWithUser(_ context.Context, tokenHash, scope string) (Session, User, error) {
	s, ok := m.sessions[tokenHash]
	if !ok || s.Scope != scope || time.Now().UTC().After(s.ExpiresAt) {
		return Session{}, User{}, ErrUnauthorized
	}
	u, ok := m.usersByID[s.UserID]
	if !ok {
		return Session{}, User{}, ErrUnauthorized
	}
	return s, u, nil
}

func (m *memoryRepo) RevokeSession(_ context.Context, tokenHash, scope string) error {
	if s, ok := m.sessions[tokenHash]; ok && s.Scope == scope {
		delete(m.sessions, tokenHash)
	}
	return nil
}

func TestArgon2idHashAndVerify(t *testing.T) {
	hash1, err := HashPassword("VayroSecret123!")
	if err != nil {
		t.Fatalf("HashPassword returned error: %v", err)
	}
	hash2, err := HashPassword("VayroSecret123!")
	if err != nil {
		t.Fatalf("HashPassword second call returned error: %v", err)
	}
	if hash1 == hash2 {
		t.Fatal("expected unique salts to produce different hashes")
	}

	ok, err := VerifyPassword("VayroSecret123!", hash1)
	if err != nil || !ok {
		t.Fatalf("expected valid password verification, got ok=%v err=%v", ok, err)
	}

	ok, err = VerifyPassword("WrongPassword!", hash1)
	if err != nil || ok {
		t.Fatalf("expected wrong password rejection, got ok=%v err=%v", ok, err)
	}

	if _, err := VerifyPassword("anything", "not-a-valid-hash"); err == nil {
		t.Fatal("expected error for malformed hash")
	}

	seedHash := "$argon2id$v=19$m=65536,t=3,p=2$P1t75f64fJvINqWjooCUNQ$ez/qOQHFFleTftW/vqazfs15HgJi2KaRZ6/wazvLVQE"
	if ok, err := VerifyPassword("Admin123!", seedHash); err != nil || !ok {
		t.Fatalf("seed admin hash failed verification: ok=%v err=%v", ok, err)
	}
}

func TestCustomerAuthCSRFAndAudienceIsolation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	repo := newMemoryRepo()
	svc := NewService(repo)
	handler := NewHandler(svc, false)
	router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), nil)
	RegisterRoutes(router, handler, svc)

	// 1. Register customer
	body := `{"email":"nadia@example.com","password":"Password123!","full_name":"Nadia Hassan"}`
	w := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("register status=%d, want 201; body=%s", w.Code, w.Body.String())
	}

	var regResp customerAuthResponse
	if err := json.Unmarshal(w.Body.Bytes(), &regResp); err != nil {
		t.Fatal(err)
	}
	if regResp.CSRFToken == "" || regResp.User.Email != "nadia@example.com" {
		t.Fatalf("unexpected register response: %+v", regResp)
	}

	var customerCookie *http.Cookie
	for _, c := range w.Result().Cookies() {
		if c.Name == CookieCustomerSession {
			customerCookie = c
		}
	}
	if customerCookie == nil || !customerCookie.HttpOnly {
		t.Fatalf("expected HttpOnly %s cookie", CookieCustomerSession)
	}

	// 2. Customer can access /api/v1/auth/me
	wMe := httptest.NewRecorder()
	reqMe := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
	reqMe.AddCookie(customerCookie)
	router.ServeHTTP(wMe, reqMe)
	if wMe.Code != http.StatusOK {
		t.Fatalf("auth/me status=%d, want 200; body=%s", wMe.Code, wMe.Body.String())
	}

	// 3. Cross-audience check: customer cookie cannot access /api/v1/admin/me
	wAdmin := httptest.NewRecorder()
	reqAdmin := httptest.NewRequest(http.MethodGet, "/api/v1/admin/me", nil)
	reqAdmin.AddCookie(customerCookie)
	router.ServeHTTP(wAdmin, reqAdmin)
	if wAdmin.Code != http.StatusUnauthorized {
		t.Fatalf("cross-audience admin/me status=%d, want 401", wAdmin.Code)
	}

	// 4. Logout without CSRF header must fail with 403 CSRF_INVALID
	wNoCSRF := httptest.NewRecorder()
	reqNoCSRF := httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", nil)
	reqNoCSRF.AddCookie(customerCookie)
	router.ServeHTTP(wNoCSRF, reqNoCSRF)
	if wNoCSRF.Code != http.StatusForbidden {
		t.Fatalf("logout without CSRF status=%d, want 403; body=%s", wNoCSRF.Code, wNoCSRF.Body.String())
	}

	// 5. Logout with valid CSRF header succeeds (204) and revokes session
	wLogout := httptest.NewRecorder()
	reqLogout := httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", nil)
	reqLogout.AddCookie(customerCookie)
	reqLogout.Header.Set(HeaderCSRFToken, regResp.CSRFToken)
	router.ServeHTTP(wLogout, reqLogout)
	if wLogout.Code != http.StatusNoContent {
		t.Fatalf("logout with CSRF status=%d, want 204; body=%s", wLogout.Code, wLogout.Body.String())
	}

	// 6. Revoked cookie is rejected
	wAfter := httptest.NewRecorder()
	reqAfter := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
	reqAfter.AddCookie(customerCookie)
	router.ServeHTTP(wAfter, reqAfter)
	if wAfter.Code != http.StatusUnauthorized {
		t.Fatalf("revoked cookie status=%d, want 401", wAfter.Code)
	}
}

func TestStaffRBACMiddleware(t *testing.T) {
	gin.SetMode(gin.TestMode)
	repo := newMemoryRepo()
	svc := NewService(repo)
	handler := NewHandler(svc, false)
	router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), nil)
	RegisterRoutes(router, handler, svc)

	// Protected test route requiring catalog.write
	router.POST("/api/v1/admin/test-catalog-write", svc.RequireStaff("catalog.write"), func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})

	// Seed a support staff user WITHOUT catalog.write and an owner WITH implicit full access
	supportHash, err := HashPassword("Support123!")
	if err != nil {
		t.Fatal(err)
	}
	supportUser, err := repo.CreateUser(context.Background(), "support@vayro.local", supportHash, "Support Agent")
	if err != nil {
		t.Fatal(err)
	}
	repo.staffByUser[supportUser.ID] = StaffMembership{
		UserID:      supportUser.ID,
		Role:        RoleSupport,
		Permissions: []string{"customers.read"},
		IsActive:    true,
	}

	ownerHash, err := HashPassword("Owner123!")
	if err != nil {
		t.Fatal(err)
	}
	ownerUser, err := repo.CreateUser(context.Background(), "owner@vayro.local", ownerHash, "Store Owner")
	if err != nil {
		t.Fatal(err)
	}
	repo.staffByUser[ownerUser.ID] = StaffMembership{
		UserID:      ownerUser.ID,
		Role:        RoleOwner,
		Permissions: []string{},
		IsActive:    true,
	}

	loginStaff := func(email, password string) (*http.Cookie, string) {
		payload := fmt.Sprintf(`{"email":%q,"password":%q}`, email, password)
		w := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodPost, "/api/v1/admin/auth/login", bytes.NewBufferString(payload))
		req.Header.Set("Content-Type", "application/json")
		router.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("staff login %s failed: %d %s", email, w.Code, w.Body.String())
		}
		var resp staffAuthResponse
		if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
			t.Fatal(err)
		}
		for _, c := range w.Result().Cookies() {
			if c.Name == CookieStaffSession {
				return c, resp.CSRFToken
			}
		}
		t.Fatalf("missing %s cookie", CookieStaffSession)
		return nil, ""
	}

	// Support staff gets 403 FORBIDDEN on catalog.write (even with valid CSRF)
	supportCookie, supportCSRF := loginStaff("support@vayro.local", "Support123!")
	wForbidden := httptest.NewRecorder()
	reqForbidden := httptest.NewRequest(http.MethodPost, "/api/v1/admin/test-catalog-write", nil)
	reqForbidden.AddCookie(supportCookie)
	reqForbidden.Header.Set(HeaderCSRFToken, supportCSRF)
	router.ServeHTTP(wForbidden, reqForbidden)
	if wForbidden.Code != http.StatusForbidden {
		t.Fatalf("support user catalog.write status=%d, want 403; body=%s", wForbidden.Code, wForbidden.Body.String())
	}

	// Owner succeeds on catalog.write with valid CSRF
	ownerCookie, ownerCSRF := loginStaff("owner@vayro.local", "Owner123!")
	wAllowed := httptest.NewRecorder()
	reqAllowed := httptest.NewRequest(http.MethodPost, "/api/v1/admin/test-catalog-write", nil)
	reqAllowed.AddCookie(ownerCookie)
	reqAllowed.Header.Set(HeaderCSRFToken, ownerCSRF)
	router.ServeHTTP(wAllowed, reqAllowed)
	if wAllowed.Code != http.StatusOK {
		t.Fatalf("owner catalog.write status=%d, want 200; body=%s", wAllowed.Code, wAllowed.Body.String())
	}

	// Cross-audience check: staff cookie cannot access /api/v1/auth/me
	wCross := httptest.NewRecorder()
	reqCross := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
	reqCross.AddCookie(ownerCookie)
	router.ServeHTTP(wCross, reqCross)
	if wCross.Code != http.StatusUnauthorized {
		t.Fatalf("staff cookie on customer /auth/me status=%d, want 401", wCross.Code)
	}
}

func TestGoogleOAuthFlowAndPasswordlessSafety(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// 1. Unconfigured Google OAuth redirects gracefully to /login?error=google_not_configured
	{
		repo := newMemoryRepo()
		svc := NewService(repo)
		handler := NewHandler(svc, false).WithGoogleOAuth(GoogleOAuthConfig{
			FrontendURL: "http://localhost:5173",
		})
		router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), nil)
		RegisterRoutes(router, handler, svc)

		w := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodGet, "/api/v1/auth/google/login", nil)
		router.ServeHTTP(w, req)

		if w.Code != http.StatusFound {
			t.Fatalf("unconfigured google login status=%d, want 302", w.Code)
		}
		if loc := w.Header().Get("Location"); loc != "http://localhost:5173/login?error=google_not_configured" {
			t.Fatalf("unexpected redirect location=%q", loc)
		}
	}

	// 2. Full Google OAuth flow using an in-memory HTTP RoundTripper for Google token & userinfo endpoints
	mockClient := &http.Client{
		Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
			switch r.URL.String() {
			case "https://mock.google.test/token":
				if err := r.ParseForm(); err != nil {
					return newMockResponse(http.StatusBadRequest, "bad form"), nil
				}
				if r.Form.Get("code") != "mock-auth-code" || r.Form.Get("client_id") != "test-client-id" || r.Form.Get("client_secret") != "test-client-secret" {
					return newMockResponse(http.StatusBadRequest, "invalid code"), nil
				}
				return newMockResponse(http.StatusOK, `{"access_token":"mock-access-token","token_type":"Bearer"}`), nil
			case "https://mock.google.test/userinfo":
				if r.Header.Get("Authorization") != "Bearer mock-access-token" {
					return newMockResponse(http.StatusUnauthorized, "unauthorized"), nil
				}
				return newMockResponse(http.StatusOK, `{"sub":"google-sub-999","email":"salma.google@example.com","email_verified":true,"name":"Salma Tarek","picture":"https://example.com/salma.jpg"}`), nil
			default:
				return newMockResponse(http.StatusNotFound, "not found"), nil
			}
		}),
	}

	repo := newMemoryRepo()
	svc := NewService(repo)
	handler := NewHandler(svc, false).WithGoogleOAuth(GoogleOAuthConfig{
		ClientID:     "test-client-id",
		ClientSecret: "test-client-secret",
		RedirectURL:  "http://localhost:8080/api/v1/auth/google/callback",
		FrontendURL:  "http://localhost:5173",
		AuthURL:      "https://accounts.google.com/o/oauth2/v2/auth",
		TokenURL:     "https://mock.google.test/token",
		UserInfoURL:  "https://mock.google.test/userinfo",
		HTTPClient:   mockClient,
	})
	router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), nil)
	RegisterRoutes(router, handler, svc)

	// Step A: Initiate Google login
	wStart := httptest.NewRecorder()
	reqStart := httptest.NewRequest(http.MethodGet, "/api/v1/auth/google/login", nil)
	router.ServeHTTP(wStart, reqStart)

	if wStart.Code != http.StatusFound {
		t.Fatalf("google login status=%d, want 302", wStart.Code)
	}
	authLoc, err := url.Parse(wStart.Header().Get("Location"))
	if err != nil {
		t.Fatal(err)
	}
	if authLoc.Host != "accounts.google.com" || authLoc.Query().Get("prompt") != "select_account" {
		t.Fatalf("unexpected Google auth redirect: %s", authLoc.String())
	}
	stateVal := authLoc.Query().Get("state")
	if stateVal == "" {
		t.Fatal("expected non-empty state query param")
	}

	var stateCookie *http.Cookie
	for _, c := range wStart.Result().Cookies() {
		if c.Name == CookieOAuthState {
			stateCookie = c
		}
	}
	if stateCookie == nil || !stateCookie.HttpOnly || stateCookie.Value != stateVal {
		t.Fatalf("expected HttpOnly %s cookie matching state", CookieOAuthState)
	}

	// Step B: Callback with wrong state must redirect with google_auth_failed
	wBadState := httptest.NewRecorder()
	reqBadState := httptest.NewRequest(http.MethodGet, "/api/v1/auth/google/callback?code=mock-auth-code&state=wrong-state", nil)
	reqBadState.AddCookie(stateCookie)
	router.ServeHTTP(wBadState, reqBadState)
	if wBadState.Code != http.StatusFound || wBadState.Header().Get("Location") != "http://localhost:5173/login?error=google_auth_failed" {
		t.Fatalf("expected google_auth_failed redirect on bad state, got %d %s", wBadState.Code, wBadState.Header().Get("Location"))
	}

	// Step C: Valid callback creates Google user, sets session cookie, and redirects to /account
	wCB := httptest.NewRecorder()
	reqCB := httptest.NewRequest(http.MethodGet, "/api/v1/auth/google/callback?code=mock-auth-code&state="+url.QueryEscape(stateVal), nil)
	reqCB.AddCookie(stateCookie)
	router.ServeHTTP(wCB, reqCB)

	if wCB.Code != http.StatusFound || wCB.Header().Get("Location") != "http://localhost:5173/account" {
		t.Fatalf("expected redirect to /account, got %d %s", wCB.Code, wCB.Header().Get("Location"))
	}

	var sessionCookie *http.Cookie
	for _, c := range wCB.Result().Cookies() {
		if c.Name == CookieCustomerSession {
			sessionCookie = c
		}
	}
	if sessionCookie == nil || !sessionCookie.HttpOnly {
		t.Fatalf("expected HttpOnly %s cookie after Google callback", CookieCustomerSession)
	}

	// Step D: /api/v1/auth/me works with the Google-created customer session
	wMe := httptest.NewRecorder()
	reqMe := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
	reqMe.AddCookie(sessionCookie)
	router.ServeHTTP(wMe, reqMe)
	if wMe.Code != http.StatusOK {
		t.Fatalf("auth/me after Google login status=%d, want 200; body=%s", wMe.Code, wMe.Body.String())
	}
	if !strings.Contains(wMe.Body.String(), `"salma.google@example.com"`) {
		t.Fatalf("expected Google user email in auth/me response, got %s", wMe.Body.String())
	}

	// Step E: Attempting password login on a Google-only account returns 400 USE_GOOGLE_LOGIN without panicking
	wPwd := httptest.NewRecorder()
	reqPwd := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBufferString(`{"email":"salma.google@example.com","password":"Password123!"}`))
	reqPwd.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(wPwd, reqPwd)
	if wPwd.Code != http.StatusBadRequest || !strings.Contains(wPwd.Body.String(), "USE_GOOGLE_LOGIN") {
		t.Fatalf("expected 400 USE_GOOGLE_LOGIN for Google-only account, got %d %s", wPwd.Code, wPwd.Body.String())
	}

	// Step F: Existing local email account links cleanly on Google sign-in without duplicating the user
	localHash, err := HashPassword("LocalPass123!")
	if err != nil {
		t.Fatal(err)
	}
	localUser, err := repo.CreateUser(context.Background(), "existing@example.com", localHash, "Existing Local")
	if err != nil {
		t.Fatal(err)
	}
	linkedRes, err := svc.AuthenticateWithGoogle(context.Background(), GoogleUserProfile{
		Sub:       "google-sub-existing",
		Email:     "existing@example.com",
		FullName:  "Existing Local",
		AvatarURL: "https://example.com/existing.jpg",
	}, SessionMetadata{})
	if err != nil {
		t.Fatalf("expected existing user link to succeed, got %v", err)
	}
	if linkedRes.User.ID != localUser.ID || linkedRes.User.GoogleSub != "google-sub-existing" {
		t.Fatalf("expected linked user ID %s with google_sub, got %+v", localUser.ID, linkedRes.User)
	}
}

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) {
	return f(r)
}

func newMockResponse(statusCode int, body string) *http.Response {
	return &http.Response{
		StatusCode: statusCode,
		Header:     http.Header{"Content-Type": []string{"application/json"}},
		Body:       io.NopCloser(strings.NewReader(body)),
	}
}
