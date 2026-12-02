package cart

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
	"sort"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"vayro/backend/internal/identity"
	httpserver "vayro/backend/internal/platform/http"
)

func TestCalculateTotals(t *testing.T) {
	// Empty bag -> zero shipping
	count, sub, ship, total := CalculateTotals(nil)
	if count != 0 || sub != 0 || ship != 0 || total != 0 {
		t.Fatalf("empty cart got %d/%d/%d/%d", count, sub, ship, total)
	}

	// Below free shipping threshold (EGP 890 < EGP 2,000 -> EGP 80 shipping)
	count, sub, ship, total = CalculateTotals([]Item{
		{PriceMinor: 89000, Quantity: 1},
	})
	if count != 1 || sub != 89000 || ship != 8000 || total != 97000 {
		t.Fatalf("below threshold got %d/%d/%d/%d", count, sub, ship, total)
	}

	// Above free shipping threshold (EGP 2,780 >= EGP 2,000 -> Free shipping)
	count, sub, ship, total = CalculateTotals([]Item{
		{PriceMinor: 89000, Quantity: 1},
		{PriceMinor: 189000, Quantity: 1},
	})
	if count != 2 || sub != 278000 || ship != 0 || total != 278000 {
		t.Fatalf("free shipping got %d/%d/%d/%d", count, sub, ship, total)
	}
}

// --- In-memory test doubles mirroring PostgreSQL constraints (including migration 000014) ---

type testVariant struct {
	ID             string
	ProductID      string
	ProductName    string
	ProductSlug    string
	SKU            string
	Color          string
	Size           string
	PriceMinor     int64
	AvailableStock int32
	Active         bool
}

type testCartRow struct {
	ID         string
	UserID     string
	GuestToken string
	Status     string // 'active', 'converted', 'merged'
	Items      map[string]testCartItemRow
}

type testCartItemRow struct {
	ID        string
	VariantID string
	Quantity  int32
}

type memoryCartRepo struct {
	mu       sync.Mutex
	variants map[string]testVariant
	carts    map[string]*testCartRow
	nextID   int
}

func newMemoryCartRepo(variants ...testVariant) *memoryCartRepo {
	vmap := make(map[string]testVariant, len(variants))
	for _, v := range variants {
		vmap[v.ID] = v
	}
	return &memoryCartRepo{
		variants: vmap,
		carts:    make(map[string]*testCartRow),
	}
}

func (m *memoryCartRepo) nextUUID(prefix string) string {
	m.nextID++
	return fmt.Sprintf("%s-0000-0000-0000-%012d", prefix, m.nextID)
}

func (m *memoryCartRepo) activeCartByUserLocked(userID string) *testCartRow {
	if userID == "" {
		return nil
	}
	for _, c := range m.carts {
		if c.Status == "active" && c.UserID == userID {
			return c
		}
	}
	return nil
}

func (m *memoryCartRepo) activeCartByGuestLocked(guestToken string) *testCartRow {
	if guestToken == "" {
		return nil
	}
	for _, c := range m.carts {
		if c.Status == "active" && c.GuestToken == guestToken {
			return c
		}
	}
	return nil
}

func (m *memoryCartRepo) createUserCartLocked(userID string) (*testCartRow, error) {
	if m.activeCartByUserLocked(userID) != nil {
		return nil, errors.New("duplicate key value violates unique constraint idx_carts_active_user")
	}
	row := &testCartRow{
		ID:     m.nextUUID("cccccccc"),
		UserID: userID,
		Status: "active",
		Items:  make(map[string]testCartItemRow),
	}
	m.carts[row.ID] = row
	return row, nil
}

func (m *memoryCartRepo) createGuestCartLocked(token string) (*testCartRow, error) {
	if m.activeCartByGuestLocked(token) != nil {
		return nil, errors.New("duplicate key value violates unique constraint idx_carts_active_guest_token")
	}
	row := &testCartRow{
		ID:         m.nextUUID("dddddddd"),
		GuestToken: token,
		Status:     "active",
		Items:      make(map[string]testCartItemRow),
	}
	m.carts[row.ID] = row
	return row, nil
}

func (m *memoryCartRepo) mergeGuestItemsLocked(guestCart, userCart *testCartRow) {
	for vid, gItem := range guestCart.Items {
		v, ok := m.variants[vid]
		if !ok || !v.Active || v.AvailableStock <= 0 {
			continue
		}
		existing := userCart.Items[vid]
		target := existing.Quantity + gItem.Quantity
		if target > v.AvailableStock {
			target = v.AvailableStock
		}
		if target <= 0 {
			continue
		}
		if existing.ID == "" {
			existing.ID = m.nextUUID("eeeeeeee")
			existing.VariantID = vid
		}
		existing.Quantity = target
		userCart.Items[vid] = existing
	}
	guestCart.Items = make(map[string]testCartItemRow)
	guestCart.Status = "merged"
}

func (m *memoryCartRepo) buildCartLocked(row *testCartRow) Cart {
	if row == nil {
		return emptyCart(StandardShippingMinor, FreeShippingThresholdMinor)
	}
	items := make([]Item, 0, len(row.Items))
	for _, it := range row.Items {
		v, ok := m.variants[it.VariantID]
		if !ok {
			continue
		}
		items = append(items, Item{
			ID:             it.ID,
			VariantID:      v.ID,
			ProductID:      v.ProductID,
			ProductName:    v.ProductName,
			ProductSlug:    v.ProductSlug,
			SKU:            v.SKU,
			Color:          v.Color,
			Size:           v.Size,
			PriceMinor:     v.PriceMinor,
			Quantity:       it.Quantity,
			LineTotalMinor: v.PriceMinor * int64(it.Quantity),
			AvailableStock: v.AvailableStock,
		})
	}
	sort.Slice(items, func(i, j int) bool { return items[i].VariantID < items[j].VariantID })
	itemCount, subtotal, shipping, total := CalculateTotalsWithShipping(items, StandardShippingMinor, FreeShippingThresholdMinor)
	return Cart{
		ID:                         row.ID,
		Items:                      items,
		ItemCount:                  itemCount,
		SubtotalMinor:              subtotal,
		ShippingMinor:              shipping,
		StandardShippingMinor:      StandardShippingMinor,
		FreeShippingThresholdMinor: FreeShippingThresholdMinor,
		TotalMinor:                 total,
	}
}

func (m *memoryCartRepo) MarkConverted(cartID string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if c, ok := m.carts[cartID]; ok {
		c.Status = "converted"
	}
}

func (m *memoryCartRepo) CartStatusByGuestToken(token string) (string, int) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, c := range m.carts {
		if c.GuestToken == token {
			return c.Status, len(c.Items)
		}
	}
	return "", 0
}

func (m *memoryCartRepo) MergeGuestCartToUser(_ context.Context, guestToken, userID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if guestToken == "" || userID == "" {
		return nil
	}
	guestCart := m.activeCartByGuestLocked(guestToken)
	if guestCart == nil {
		return nil
	}
	userCart := m.activeCartByUserLocked(userID)
	if userCart == nil {
		var err error
		userCart, err = m.createUserCartLocked(userID)
		if err != nil {
			return err
		}
	}
	m.mergeGuestItemsLocked(guestCart, userCart)
	return nil
}

func (m *memoryCartRepo) GetCart(_ context.Context, owner Owner) (CartResult, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	if owner.UserID != "" {
		clearGuest := owner.GuestToken != ""
		userCart := m.activeCartByUserLocked(owner.UserID)
		guestCart := m.activeCartByGuestLocked(owner.GuestToken)
		if guestCart != nil {
			if userCart == nil {
				var err error
				userCart, err = m.createUserCartLocked(owner.UserID)
				if err != nil {
					return CartResult{}, err
				}
			}
			m.mergeGuestItemsLocked(guestCart, userCart)
		}
		return CartResult{
			Cart:             m.buildCartLocked(userCart),
			ClearGuestCookie: clearGuest,
		}, nil
	}

	guestCart := m.activeCartByGuestLocked(owner.GuestToken)
	return CartResult{Cart: m.buildCartLocked(guestCart)}, nil
}

func (m *memoryCartRepo) AddItem(_ context.Context, owner Owner, variantID string, quantity int32) (CartResult, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	v, ok := m.variants[variantID]
	if !ok || !v.Active {
		return CartResult{}, ErrVariantNotFound
	}

	var targetCart *testCartRow
	var newToken string
	var clearGuest bool

	if owner.UserID != "" {
		clearGuest = owner.GuestToken != ""
		targetCart = m.activeCartByUserLocked(owner.UserID)
		if targetCart == nil {
			var err error
			targetCart, err = m.createUserCartLocked(owner.UserID)
			if err != nil {
				return CartResult{}, err
			}
		}
		if guestCart := m.activeCartByGuestLocked(owner.GuestToken); guestCart != nil {
			m.mergeGuestItemsLocked(guestCart, targetCart)
		}
	} else {
		targetCart = m.activeCartByGuestLocked(owner.GuestToken)
		if targetCart == nil {
			// Mirror repository.go: always mint a fresh token so stale converted/merged
			// cookies never collide with historical carts.
			token := m.nextUUID("99999999")
			var err error
			targetCart, err = m.createGuestCartLocked(token)
			if err != nil {
				return CartResult{}, err
			}
			newToken = token
		}
	}

	existing := targetCart.Items[variantID]
	if existing.Quantity+quantity > v.AvailableStock {
		return CartResult{}, ErrInsufficientStock
	}
	if existing.ID == "" {
		existing.ID = m.nextUUID("eeeeeeee")
		existing.VariantID = variantID
	}
	existing.Quantity += quantity
	targetCart.Items[variantID] = existing

	return CartResult{
		Cart:             m.buildCartLocked(targetCart),
		NewGuestToken:    newToken,
		ClearGuestCookie: clearGuest,
	}, nil
}

func (m *memoryCartRepo) UpdateItem(_ context.Context, owner Owner, itemID string, quantity int32) (CartResult, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var row *testCartRow
	if owner.UserID != "" {
		row = m.activeCartByUserLocked(owner.UserID)
	} else {
		row = m.activeCartByGuestLocked(owner.GuestToken)
	}
	if row == nil {
		return CartResult{}, ErrItemNotFound
	}
	for vid, it := range row.Items {
		if it.ID == itemID {
			if quantity <= 0 {
				delete(row.Items, vid)
			} else {
				if quantity > m.variants[vid].AvailableStock {
					return CartResult{}, ErrInsufficientStock
				}
				it.Quantity = quantity
				row.Items[vid] = it
			}
			return CartResult{Cart: m.buildCartLocked(row)}, nil
		}
	}
	return CartResult{}, ErrItemNotFound
}

func (m *memoryCartRepo) RemoveItem(ctx context.Context, owner Owner, itemID string) (CartResult, error) {
	return m.UpdateItem(ctx, owner, itemID, 0)
}

// --- In-memory identity.Repository for full-stack HTTP tests ---

type memoryIdentityRepo struct {
	usersByEmail     map[string]identity.User
	usersByID        map[string]identity.User
	usersByGoogleSub map[string]identity.User
	sessions         map[string]identity.Session
	nextID           int
}

func newMemoryIdentityRepo() *memoryIdentityRepo {
	return &memoryIdentityRepo{
		usersByEmail:     make(map[string]identity.User),
		usersByID:        make(map[string]identity.User),
		usersByGoogleSub: make(map[string]identity.User),
		sessions:         make(map[string]identity.Session),
	}
}

func (m *memoryIdentityRepo) CreateUser(_ context.Context, email, passwordHash, fullName string) (identity.User, error) {
	if _, exists := m.usersByEmail[email]; exists {
		return identity.User{}, identity.ErrEmailAlreadyTaken
	}
	m.nextID++
	now := time.Now().UTC()
	u := identity.User{
		ID:           fmt.Sprintf("aaaaaaaa-0000-0000-0000-%012d", m.nextID),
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

func (m *memoryIdentityRepo) CreateGoogleUser(_ context.Context, email, fullName, googleSub, avatarURL string) (identity.User, error) {
	if _, exists := m.usersByEmail[email]; exists {
		return identity.User{}, identity.ErrEmailAlreadyTaken
	}
	m.nextID++
	now := time.Now().UTC()
	u := identity.User{
		ID:           fmt.Sprintf("aaaaaaaa-0000-0000-0000-%012d", m.nextID),
		Email:        email,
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

func (m *memoryIdentityRepo) GetUserByEmail(_ context.Context, email string) (identity.User, error) {
	u, ok := m.usersByEmail[email]
	if !ok {
		return identity.User{}, identity.ErrInvalidCredentials
	}
	return u, nil
}

func (m *memoryIdentityRepo) GetUserByGoogleSub(_ context.Context, googleSub string) (identity.User, error) {
	u, ok := m.usersByGoogleSub[googleSub]
	if !ok {
		return identity.User{}, identity.ErrUserNotFound
	}
	return u, nil
}

func (m *memoryIdentityRepo) LinkGoogleAccount(_ context.Context, userID, googleSub, avatarURL string) (identity.User, error) {
	u, ok := m.usersByID[userID]
	if !ok {
		return identity.User{}, identity.ErrUserNotFound
	}
	u.GoogleSub = googleSub
	u.AvatarURL = avatarURL
	m.usersByID[userID] = u
	m.usersByEmail[u.Email] = u
	m.usersByGoogleSub[googleSub] = u
	return u, nil
}

func (m *memoryIdentityRepo) GetStaffMembershipByUserID(_ context.Context, _ string) (identity.StaffMembership, error) {
	return identity.StaffMembership{}, identity.ErrNotStaff
}

func (m *memoryIdentityRepo) CreateSession(_ context.Context, userID, tokenHash, scope, csrfToken string, _ identity.SessionMetadata, expiresAt time.Time) (identity.Session, error) {
	m.nextID++
	s := identity.Session{
		ID:        fmt.Sprintf("bbbbbbbb-0000-0000-0000-%012d", m.nextID),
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

func (m *memoryIdentityRepo) GetActiveSessionWithUser(_ context.Context, tokenHash, scope string) (identity.Session, identity.User, error) {
	s, ok := m.sessions[tokenHash]
	if !ok || s.Scope != scope || time.Now().UTC().After(s.ExpiresAt) {
		return identity.Session{}, identity.User{}, identity.ErrUnauthorized
	}
	u, ok := m.usersByID[s.UserID]
	if !ok {
		return identity.Session{}, identity.User{}, identity.ErrUnauthorized
	}
	return s, u, nil
}

func (m *memoryIdentityRepo) RevokeSession(_ context.Context, tokenHash, scope string) error {
	if s, ok := m.sessions[tokenHash]; ok && s.Scope == scope {
		delete(m.sessions, tokenHash)
	}
	return nil
}

type mockRoundTripper func(*http.Request) (*http.Response, error)

func (f mockRoundTripper) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func findCookie(resp *http.Response, name string) *http.Cookie {
	for _, c := range resp.Cookies() {
		if c.Name == name {
			return c
		}
	}
	return nil
}

func setupCartAndAuthRouter(t *testing.T, googleCfg *identity.GoogleOAuthConfig) (*gin.Engine, *memoryCartRepo, *memoryIdentityRepo) {
	t.Helper()
	gin.SetMode(gin.TestMode)

	varA := testVariant{
		ID: "11111111-1111-1111-1111-111111111111", ProductID: "p1", ProductName: "Essential Boxy Tee",
		ProductSlug: "essential-boxy-tee", SKU: "TEE-BLK-M", Color: "Black", Size: "M", PriceMinor: 89000, AvailableStock: 3, Active: true,
	}
	varB := testVariant{
		ID: "22222222-2222-2222-2222-222222222222", ProductID: "p2", ProductName: "Everyday Hoodie",
		ProductSlug: "everyday-hoodie", SKU: "HDY-CHR-L", Color: "Charcoal", Size: "L", PriceMinor: 189000, AvailableStock: 10, Active: true,
	}
	varC := testVariant{
		ID: "33333333-3333-3333-3333-333333333333", ProductID: "p3", ProductName: "Relaxed Trouser",
		ProductSlug: "relaxed-trouser", SKU: "TRS-OLV-M", Color: "Olive", Size: "M", PriceMinor: 145000, AvailableStock: 8, Active: true,
	}

	cartRepo := newMemoryCartRepo(varA, varB, varC)
	cartSvc := NewService(cartRepo)

	idRepo := newMemoryIdentityRepo()
	idSvc := identity.NewService(idRepo)
	idHandler := identity.NewHandler(idSvc, false).WithCartMerger(cartSvc)
	if googleCfg != nil {
		idHandler = idHandler.WithGoogleOAuth(*googleCfg)
	}

	cartHandler := NewHandler(cartSvc, idSvc, false)

	router := httpserver.NewRouter(slog.New(slog.NewJSONHandler(io.Discard, nil)), nil)
	identity.RegisterRoutes(router, idHandler, idSvc)
	RegisterRoutes(router, cartHandler, idSvc)

	return router, cartRepo, idRepo
}

// TestCartPersistenceAcrossLogoutAndLogin verifies that a customer's cart items persist
// in the database across logout (where only cookies/session are cleared) and reappear
// identically when the customer logs back in.
func TestCartPersistenceAcrossLogoutAndLogin(t *testing.T) {
	router, _, _ := setupCartAndAuthRouter(t, nil)

	const varA = "11111111-1111-1111-1111-111111111111"
	const varB = "22222222-2222-2222-2222-222222222222"

	// 1. Register customer
	wReg := httptest.NewRecorder()
	reqReg := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register",
		bytes.NewBufferString(`{"email":"omar@example.com","password":"Password123!","full_name":"Omar Adel"}`))
	reqReg.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(wReg, reqReg)
	if wReg.Code != http.StatusCreated {
		t.Fatalf("register failed: %d %s", wReg.Code, wReg.Body.String())
	}
	var regResp struct {
		CSRFToken string `json:"csrf_token"`
	}
	if err := json.Unmarshal(wReg.Body.Bytes(), &regResp); err != nil {
		t.Fatal(err)
	}
	sessCookie := findCookie(wReg.Result(), identity.CookieCustomerSession)
	if sessCookie == nil {
		t.Fatal("missing customer session cookie after register")
	}

	// 2. Mismatched CSRF token on mutating cart endpoint must return 403 CSRF_INVALID
	wBadCSRF := httptest.NewRecorder()
	reqBadCSRF := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/cart/items",
		bytes.NewBufferString(fmt.Sprintf(`{"variant_id":%q,"quantity":1}`, varA)))
	reqBadCSRF.Header.Set("Content-Type", "application/json")
	reqBadCSRF.Header.Set(identity.HeaderCSRFToken, "forged-token")
	reqBadCSRF.AddCookie(sessCookie)
	router.ServeHTTP(wBadCSRF, reqBadCSRF)
	if wBadCSRF.Code != http.StatusForbidden {
		t.Fatalf("mismatched CSRF status=%d, want 403; body=%s", wBadCSRF.Code, wBadCSRF.Body.String())
	}

	// 3. Add Variant A (qty 2) and Variant B (qty 1) as logged-in customer
	for _, body := range []string{
		fmt.Sprintf(`{"variant_id":%q,"quantity":2}`, varA),
		fmt.Sprintf(`{"variant_id":%q,"quantity":1}`, varB),
	} {
		wAdd := httptest.NewRecorder()
		reqAdd := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/cart/items", bytes.NewBufferString(body))
		reqAdd.Header.Set("Content-Type", "application/json")
		reqAdd.Header.Set(identity.HeaderCSRFToken, regResp.CSRFToken)
		reqAdd.AddCookie(sessCookie)
		router.ServeHTTP(wAdd, reqAdd)
		if wAdd.Code != http.StatusOK {
			t.Fatalf("add item failed: %d %s", wAdd.Code, wAdd.Body.String())
		}
		if gc := findCookie(wAdd.Result(), CookieGuestCart); gc != nil && gc.Value != "" {
			t.Fatalf("logged-in customer add should never mint a guest cart cookie, got %+v", gc)
		}
	}

	// 4. Logout customer -> must clear session AND guest cookie, without deleting DB cart
	wOut := httptest.NewRecorder()
	reqOut := httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", nil)
	reqOut.Header.Set(identity.HeaderCSRFToken, regResp.CSRFToken)
	reqOut.AddCookie(sessCookie)
	router.ServeHTTP(wOut, reqOut)
	if wOut.Code != http.StatusNoContent {
		t.Fatalf("logout failed: %d %s", wOut.Code, wOut.Body.String())
	}
	if clearedGuest := findCookie(wOut.Result(), CookieGuestCart); clearedGuest == nil || clearedGuest.MaxAge >= 0 {
		t.Fatalf("expected logout to expire %s cookie, got %+v", CookieGuestCart, clearedGuest)
	}

	// 5. Anonymous GET /cart after logout returns 0 items
	wGuest := httptest.NewRecorder()
	reqGuest := httptest.NewRequest(http.MethodGet, "/api/v1/storefront/cart", nil)
	router.ServeHTTP(wGuest, reqGuest)
	if wGuest.Code != http.StatusOK {
		t.Fatalf("guest GET cart status=%d", wGuest.Code)
	}
	var guestCart Cart
	if err := json.Unmarshal(wGuest.Body.Bytes(), &guestCart); err != nil {
		t.Fatal(err)
	}
	if guestCart.ItemCount != 0 || len(guestCart.Items) != 0 {
		t.Fatalf("expected empty cart after logout, got %+v", guestCart)
	}

	// 6. Customer logs back in -> persisted items reappear identically
	wLogin := httptest.NewRecorder()
	reqLogin := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login",
		bytes.NewBufferString(`{"email":"omar@example.com","password":"Password123!"}`))
	reqLogin.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(wLogin, reqLogin)
	if wLogin.Code != http.StatusOK {
		t.Fatalf("login failed: %d %s", wLogin.Code, wLogin.Body.String())
	}
	newSessCookie := findCookie(wLogin.Result(), identity.CookieCustomerSession)
	if newSessCookie == nil {
		t.Fatal("missing customer session cookie after login")
	}

	wCart := httptest.NewRecorder()
	reqCart := httptest.NewRequest(http.MethodGet, "/api/v1/storefront/cart", nil)
	reqCart.AddCookie(newSessCookie)
	router.ServeHTTP(wCart, reqCart)
	if wCart.Code != http.StatusOK {
		t.Fatalf("customer GET cart after re-login failed: %d %s", wCart.Code, wCart.Body.String())
	}

	var restored Cart
	if err := json.Unmarshal(wCart.Body.Bytes(), &restored); err != nil {
		t.Fatal(err)
	}
	if restored.ItemCount != 3 || len(restored.Items) != 2 {
		t.Fatalf("expected 2 line items (total qty 3) after re-login, got count=%d items=%+v", restored.ItemCount, restored.Items)
	}
	qtyByVariant := map[string]int32{}
	for _, it := range restored.Items {
		qtyByVariant[it.VariantID] = it.Quantity
	}
	if qtyByVariant[varA] != 2 || qtyByVariant[varB] != 1 {
		t.Fatalf("unexpected persisted quantities after re-login: %+v", qtyByVariant)
	}
}

// TestGuestCartMergeOnLoginAndGoogleOAuth verifies atomic guest-to-customer cart merging
// across BOTH local login and Google OAuth callback, including combining quantities,
// preserving existing customer items, clamping to available stock, marking the guest
// cart merged, and clearing vayro_guest_cart.
func TestGuestCartMergeOnLoginAndGoogleOAuth(t *testing.T) {
	const varA = "11111111-1111-1111-1111-111111111111" // stock = 3
	const varB = "22222222-2222-2222-2222-222222222222" // stock = 10
	const varC = "33333333-3333-3333-3333-333333333333" // stock = 8

	t.Run("local_login_merges_and_combines_guest_and_customer_carts", func(t *testing.T) {
		router, cartRepo, idRepo := setupCartAndAuthRouter(t, nil)

		// Pre-seed customer with Variant A (qty 2) and Variant B (qty 1)
		pwdHash, err := identity.HashPassword("Password123!")
		if err != nil {
			t.Fatal(err)
		}
		user, err := idRepo.CreateUser(context.Background(), "layla@example.com", pwdHash, "Layla Nabil")
		if err != nil {
			t.Fatal(err)
		}
		if _, err := cartRepo.AddItem(context.Background(), Owner{UserID: user.ID}, varA, 2); err != nil {
			t.Fatal(err)
		}
		if _, err := cartRepo.AddItem(context.Background(), Owner{UserID: user.ID}, varB, 1); err != nil {
			t.Fatal(err)
		}

		// Guest adds Variant A (qty 1) and Variant C (qty 2)
		wG1 := httptest.NewRecorder()
		reqG1 := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/cart/items",
			bytes.NewBufferString(fmt.Sprintf(`{"variant_id":%q,"quantity":1}`, varA)))
		reqG1.Header.Set("Content-Type", "application/json")
		router.ServeHTTP(wG1, reqG1)
		if wG1.Code != http.StatusOK {
			t.Fatalf("guest add 1 failed: %d %s", wG1.Code, wG1.Body.String())
		}
		guestCookie := findCookie(wG1.Result(), CookieGuestCart)
		if guestCookie == nil || guestCookie.Value == "" {
			t.Fatal("expected guest cart cookie")
		}

		wG2 := httptest.NewRecorder()
		reqG2 := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/cart/items",
			bytes.NewBufferString(fmt.Sprintf(`{"variant_id":%q,"quantity":2}`, varC)))
		reqG2.Header.Set("Content-Type", "application/json")
		reqG2.AddCookie(guestCookie)
		router.ServeHTTP(wG2, reqG2)
		if wG2.Code != http.StatusOK {
			t.Fatalf("guest add 2 failed: %d %s", wG2.Code, wG2.Body.String())
		}

		// Guest logs in with vayro_guest_cart cookie attached -> eager merge triggers
		wLogin := httptest.NewRecorder()
		reqLogin := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login",
			bytes.NewBufferString(`{"email":"layla@example.com","password":"Password123!"}`))
		reqLogin.Header.Set("Content-Type", "application/json")
		reqLogin.AddCookie(guestCookie)
		router.ServeHTTP(wLogin, reqLogin)
		if wLogin.Code != http.StatusOK {
			t.Fatalf("login failed: %d %s", wLogin.Code, wLogin.Body.String())
		}

		if cleared := findCookie(wLogin.Result(), CookieGuestCart); cleared == nil || cleared.MaxAge >= 0 {
			t.Fatalf("expected login to expire %s cookie after merge, got %+v", CookieGuestCart, cleared)
		}
		if status, remaining := cartRepo.CartStatusByGuestToken(guestCookie.Value); status != "merged" || remaining != 0 {
			t.Fatalf("expected guest cart status='merged' with 0 items, got status=%q items=%d", status, remaining)
		}

		sessCookie := findCookie(wLogin.Result(), identity.CookieCustomerSession)
		wCart := httptest.NewRecorder()
		reqCart := httptest.NewRequest(http.MethodGet, "/api/v1/storefront/cart", nil)
		reqCart.AddCookie(sessCookie)
		router.ServeHTTP(wCart, reqCart)

		var merged Cart
		if err := json.Unmarshal(wCart.Body.Bytes(), &merged); err != nil {
			t.Fatal(err)
		}
		if merged.ItemCount != 6 || len(merged.Items) != 3 {
			t.Fatalf("expected 3 items (total qty 6), got count=%d items=%+v", merged.ItemCount, merged.Items)
		}
		qtyByVariant := map[string]int32{}
		for _, it := range merged.Items {
			qtyByVariant[it.VariantID] = it.Quantity
		}
		if qtyByVariant[varA] != 3 || qtyByVariant[varB] != 1 || qtyByVariant[varC] != 2 {
			t.Fatalf("unexpected merged quantities: %+v", qtyByVariant)
		}
	})

	t.Run("google_oauth_callback_merges_guest_cart_and_clamps_stock", func(t *testing.T) {
		mockClient := &http.Client{
			Transport: mockRoundTripper(func(r *http.Request) (*http.Response, error) {
				switch r.URL.String() {
				case "https://mock.google.test/token":
					return &http.Response{
						StatusCode: http.StatusOK,
						Header:     http.Header{"Content-Type": []string{"application/json"}},
						Body:       io.NopCloser(strings.NewReader(`{"access_token":"tok-123","token_type":"Bearer"}`)),
					}, nil
				case "https://mock.google.test/userinfo":
					return &http.Response{
						StatusCode: http.StatusOK,
						Header:     http.Header{"Content-Type": []string{"application/json"}},
						Body:       io.NopCloser(strings.NewReader(`{"sub":"g-sub-777","email":"nour.google@example.com","email_verified":true,"name":"Nour Hany","picture":"https://example.com/nour.jpg"}`)),
					}, nil
				default:
					return &http.Response{StatusCode: http.StatusNotFound, Body: io.NopCloser(strings.NewReader(""))}, nil
				}
			}),
		}

		router, cartRepo, idRepo := setupCartAndAuthRouter(t, &identity.GoogleOAuthConfig{
			ClientID:     "cid",
			ClientSecret: "csec",
			RedirectURL:  "http://localhost:8080/api/v1/auth/google/callback",
			FrontendURL:  "http://localhost:5173",
			TokenURL:     "https://mock.google.test/token",
			UserInfoURL:  "https://mock.google.test/userinfo",
			HTTPClient:   mockClient,
		})

		// Pre-seed Google customer with Variant A (qty 2; stock max is 3)
		gUser, err := idRepo.CreateGoogleUser(context.Background(), "nour.google@example.com", "Nour Hany", "g-sub-777", "")
		if err != nil {
			t.Fatal(err)
		}
		if _, err := cartRepo.AddItem(context.Background(), Owner{UserID: gUser.ID}, varA, 2); err != nil {
			t.Fatal(err)
		}

		// Guest adds Variant A (qty 2 -> 2+2 exceeds stock 3, should clamp to 3!) and Variant B (qty 1)
		wG1 := httptest.NewRecorder()
		reqG1 := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/cart/items",
			bytes.NewBufferString(fmt.Sprintf(`{"variant_id":%q,"quantity":2}`, varA)))
		reqG1.Header.Set("Content-Type", "application/json")
		router.ServeHTTP(wG1, reqG1)
		guestCookie := findCookie(wG1.Result(), CookieGuestCart)
		if guestCookie == nil {
			t.Fatal("missing guest cookie")
		}

		wG2 := httptest.NewRecorder()
		reqG2 := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/cart/items",
			bytes.NewBufferString(fmt.Sprintf(`{"variant_id":%q,"quantity":1}`, varB)))
		reqG2.Header.Set("Content-Type", "application/json")
		reqG2.AddCookie(guestCookie)
		router.ServeHTTP(wG2, reqG2)

		// Start Google OAuth to get state cookie
		wStart := httptest.NewRecorder()
		router.ServeHTTP(wStart, httptest.NewRequest(http.MethodGet, "/api/v1/auth/google/login", nil))
		stateCookie := findCookie(wStart.Result(), identity.CookieOAuthState)
		if stateCookie == nil {
			t.Fatal("missing oauth state cookie")
		}

		// Complete Google callback carrying BOTH state cookie and guest cart cookie
		wCB := httptest.NewRecorder()
		reqCB := httptest.NewRequest(http.MethodGet, "/api/v1/auth/google/callback?code=auth-code&state="+url.QueryEscape(stateCookie.Value), nil)
		reqCB.AddCookie(stateCookie)
		reqCB.AddCookie(guestCookie)
		router.ServeHTTP(wCB, reqCB)
		if wCB.Code != http.StatusFound || wCB.Header().Get("Location") != "http://localhost:5173/account" {
			t.Fatalf("unexpected google callback redirect: %d %s", wCB.Code, wCB.Header().Get("Location"))
		}

		if cleared := findCookie(wCB.Result(), CookieGuestCart); cleared == nil || cleared.MaxAge >= 0 {
			t.Fatalf("expected google callback to expire %s cookie, got %+v", CookieGuestCart, cleared)
		}
		if status, remaining := cartRepo.CartStatusByGuestToken(guestCookie.Value); status != "merged" || remaining != 0 {
			t.Fatalf("expected guest cart status='merged' with 0 items, got status=%q items=%d", status, remaining)
		}

		sessCookie := findCookie(wCB.Result(), identity.CookieCustomerSession)
		wCart := httptest.NewRecorder()
		reqCart := httptest.NewRequest(http.MethodGet, "/api/v1/storefront/cart", nil)
		reqCart.AddCookie(sessCookie)
		router.ServeHTTP(wCart, reqCart)

		var merged Cart
		if err := json.Unmarshal(wCart.Body.Bytes(), &merged); err != nil {
			t.Fatal(err)
		}
		if merged.ItemCount != 4 || len(merged.Items) != 2 {
			t.Fatalf("expected 2 items (clamped total qty 4), got count=%d items=%+v", merged.ItemCount, merged.Items)
		}
		qtyByVariant := map[string]int32{}
		for _, it := range merged.Items {
			qtyByVariant[it.VariantID] = it.Quantity
		}
		if qtyByVariant[varA] != 3 || qtyByVariant[varB] != 1 {
			t.Fatalf("expected varA clamped to 3 and varB=1, got %+v", qtyByVariant)
		}
	})
}

// TestAddToCartAfterPreviousOrderCheckout verifies that once an active cart is converted
// by checkout, both logged-in customers and guests (even when the browser still sends the
// stale converted vayro_guest_cart cookie) seamlessly create a brand-new active cart
// without hitting unique constraint errors.
func TestAddToCartAfterPreviousOrderCheckout(t *testing.T) {
	const varA = "11111111-1111-1111-1111-111111111111"
	const varB = "22222222-2222-2222-2222-222222222222"

	t.Run("customer_creates_fresh_active_cart_after_checkout", func(t *testing.T) {
		router, cartRepo, _ := setupCartAndAuthRouter(t, nil)

		wReg := httptest.NewRecorder()
		reqReg := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register",
			bytes.NewBufferString(`{"email":"karim@example.com","password":"Password123!","full_name":"Karim Samy"}`))
		reqReg.Header.Set("Content-Type", "application/json")
		router.ServeHTTP(wReg, reqReg)
		var regResp struct {
			CSRFToken string `json:"csrf_token"`
		}
		_ = json.Unmarshal(wReg.Body.Bytes(), &regResp)
		sessCookie := findCookie(wReg.Result(), identity.CookieCustomerSession)

		// First cart before checkout
		w1 := httptest.NewRecorder()
		req1 := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/cart/items",
			bytes.NewBufferString(fmt.Sprintf(`{"variant_id":%q,"quantity":1}`, varA)))
		req1.Header.Set("Content-Type", "application/json")
		req1.Header.Set(identity.HeaderCSRFToken, regResp.CSRFToken)
		req1.AddCookie(sessCookie)
		router.ServeHTTP(w1, req1)
		if w1.Code != http.StatusOK {
			t.Fatalf("first add failed: %d %s", w1.Code, w1.Body.String())
		}
		var firstCart Cart
		_ = json.Unmarshal(w1.Body.Bytes(), &firstCart)

		// Simulate checkout converting firstCart
		cartRepo.MarkConverted(firstCart.ID)

		// Adding a new item post-checkout must succeed on a fresh active cart
		w2 := httptest.NewRecorder()
		req2 := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/cart/items",
			bytes.NewBufferString(fmt.Sprintf(`{"variant_id":%q,"quantity":2}`, varB)))
		req2.Header.Set("Content-Type", "application/json")
		req2.Header.Set(identity.HeaderCSRFToken, regResp.CSRFToken)
		req2.AddCookie(sessCookie)
		router.ServeHTTP(w2, req2)
		if w2.Code != http.StatusOK {
			t.Fatalf("post-checkout add failed: %d %s", w2.Code, w2.Body.String())
		}
		var secondCart Cart
		_ = json.Unmarshal(w2.Body.Bytes(), &secondCart)

		if secondCart.ID == firstCart.ID {
			t.Fatalf("expected fresh cart ID after checkout, got same ID %s", secondCart.ID)
		}
		if secondCart.ItemCount != 2 || len(secondCart.Items) != 1 || secondCart.Items[0].VariantID != varB {
			t.Fatalf("unexpected post-checkout cart contents: %+v", secondCart)
		}
	})

	t.Run("guest_with_stale_converted_cookie_mints_fresh_token_without_collision", func(t *testing.T) {
		router, cartRepo, _ := setupCartAndAuthRouter(t, nil)

		// Guest adds item -> gets guest cookie T1
		w1 := httptest.NewRecorder()
		req1 := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/cart/items",
			bytes.NewBufferString(fmt.Sprintf(`{"variant_id":%q,"quantity":1}`, varA)))
		req1.Header.Set("Content-Type", "application/json")
		router.ServeHTTP(w1, req1)
		if w1.Code != http.StatusOK {
			t.Fatalf("guest add 1 failed: %d %s", w1.Code, w1.Body.String())
		}
		var firstCart Cart
		_ = json.Unmarshal(w1.Body.Bytes(), &firstCart)
		oldGuestCookie := findCookie(w1.Result(), CookieGuestCart)
		if oldGuestCookie == nil || oldGuestCookie.Value == "" {
			t.Fatal("missing guest cart cookie")
		}

		// Simulate guest checkout converting firstCart
		cartRepo.MarkConverted(firstCart.ID)

		// Browser still sends oldGuestCookie on next Add to Bag -> must NOT collide, must mint new token T2
		w2 := httptest.NewRecorder()
		req2 := httptest.NewRequest(http.MethodPost, "/api/v1/storefront/cart/items",
			bytes.NewBufferString(fmt.Sprintf(`{"variant_id":%q,"quantity":1}`, varB)))
		req2.Header.Set("Content-Type", "application/json")
		req2.AddCookie(oldGuestCookie)
		router.ServeHTTP(w2, req2)
		if w2.Code != http.StatusOK {
			t.Fatalf("guest post-checkout add failed: %d %s", w2.Code, w2.Body.String())
		}

		var secondCart Cart
		_ = json.Unmarshal(w2.Body.Bytes(), &secondCart)
		newGuestCookie := findCookie(w2.Result(), CookieGuestCart)

		if secondCart.ID == firstCart.ID {
			t.Fatalf("expected fresh guest cart ID after checkout, got same ID %s", secondCart.ID)
		}
		if newGuestCookie == nil || newGuestCookie.Value == "" || newGuestCookie.Value == oldGuestCookie.Value {
			t.Fatalf("expected fresh rotated guest token after converted cart, old=%q new=%+v", oldGuestCookie.Value, newGuestCookie)
		}
		if secondCart.ItemCount != 1 || secondCart.Items[0].VariantID != varB {
			t.Fatalf("unexpected guest post-checkout cart: %+v", secondCart)
		}
	})
}
