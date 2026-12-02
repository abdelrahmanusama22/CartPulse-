package identity

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

const (
	defaultGoogleAuthURL     = "https://accounts.google.com/o/oauth2/v2/auth"
	defaultGoogleTokenURL    = "https://oauth2.googleapis.com/token"
	defaultGoogleUserInfoURL = "https://www.googleapis.com/oauth2/v3/userinfo"
	defaultFrontendURL       = "http://localhost:5173"
	oauthStateCookieMaxAge   = 600
)

type GoogleOAuthConfig struct {
	ClientID     string
	ClientSecret string
	RedirectURL  string
	FrontendURL  string
	AuthURL      string
	TokenURL     string
	UserInfoURL  string
	HTTPClient   *http.Client
}

type googleTokenResponse struct {
	AccessToken string `json:"access_token"`
	TokenType   string `json:"token_type"`
	IDToken     string `json:"id_token"`
}

type googleUserInfoResponse struct {
	Sub           string `json:"sub"`
	Email         string `json:"email"`
	EmailVerified bool   `json:"email_verified"`
	Name          string `json:"name"`
	Picture       string `json:"picture"`
}

func (h *Handler) GoogleLogin(c *gin.Context) {
	if !h.isGoogleConfigured() {
		c.Redirect(http.StatusFound, h.frontendURL()+"/login?error=google_not_configured")
		return
	}

	state, err := GenerateCSRFToken()
	if err != nil {
		c.Redirect(http.StatusFound, h.frontendURL()+"/login?error=google_auth_failed")
		return
	}

	http.SetCookie(c.Writer, &http.Cookie{
		Name:     CookieOAuthState,
		Value:    state,
		Path:     "/",
		MaxAge:   oauthStateCookieMaxAge,
		Expires:  time.Now().UTC().Add(oauthStateCookieMaxAge * time.Second),
		HttpOnly: true,
		Secure:   h.secureCookies,
		SameSite: http.SameSiteLaxMode,
	})

	authURL := h.googleOAuth.AuthURL
	if authURL == "" {
		authURL = defaultGoogleAuthURL
	}

	params := url.Values{}
	params.Set("client_id", h.googleOAuth.ClientID)
	params.Set("redirect_uri", h.googleOAuth.RedirectURL)
	params.Set("response_type", "code")
	params.Set("scope", "openid email profile")
	params.Set("state", state)
	params.Set("prompt", "select_account")

	c.Redirect(http.StatusFound, authURL+"?"+params.Encode())
}

func (h *Handler) GoogleCallback(c *gin.Context) {
	// Always clear the single-use OAuth state cookie immediately.
	h.clearSessionCookie(c, CookieOAuthState)

	if !h.isGoogleConfigured() {
		c.Redirect(http.StatusFound, h.frontendURL()+"/login?error=google_not_configured")
		return
	}

	if c.Query("error") != "" {
		c.Redirect(http.StatusFound, h.frontendURL()+"/login?error=google_auth_failed")
		return
	}

	queryState := c.Query("state")
	code := c.Query("code")
	cookieState, err := c.Cookie(CookieOAuthState)
	if err != nil || queryState == "" || code == "" ||
		subtle.ConstantTimeCompare([]byte(queryState), []byte(cookieState)) != 1 {
		c.Redirect(http.StatusFound, h.frontendURL()+"/login?error=google_auth_failed")
		return
	}

	accessToken, err := h.exchangeGoogleCode(c.Request.Context(), code)
	if err != nil {
		c.Redirect(http.StatusFound, h.frontendURL()+"/login?error=google_auth_failed")
		return
	}

	profile, err := h.fetchGoogleUserInfo(c.Request.Context(), accessToken)
	if err != nil {
		c.Redirect(http.StatusFound, h.frontendURL()+"/login?error=google_auth_failed")
		return
	}

	res, err := h.service.AuthenticateWithGoogle(c.Request.Context(), profile, requestMetadata(c))
	if err != nil {
		c.Redirect(http.StatusFound, h.frontendURL()+"/login?error=google_auth_failed")
		return
	}

	h.mergeGuestCart(c, res.User.ID)
	h.setSessionCookie(c, CookieCustomerSession, res.RawToken, res.ExpiresAt)
	c.Redirect(http.StatusFound, h.frontendURL()+"/account")
}

func (h *Handler) isGoogleConfigured() bool {
	return strings.TrimSpace(h.googleOAuth.ClientID) != "" &&
		strings.TrimSpace(h.googleOAuth.ClientSecret) != "" &&
		strings.TrimSpace(h.googleOAuth.RedirectURL) != ""
}

func (h *Handler) frontendURL() string {
	trimmed := strings.TrimRight(strings.TrimSpace(h.googleOAuth.FrontendURL), "/")
	if trimmed == "" {
		return defaultFrontendURL
	}
	return trimmed
}

func (h *Handler) oauthHTTPClient() *http.Client {
	if h.googleOAuth.HTTPClient != nil {
		return h.googleOAuth.HTTPClient
	}
	return &http.Client{Timeout: 10 * time.Second}
}

func (h *Handler) exchangeGoogleCode(ctx context.Context, code string) (string, error) {
	tokenURL := h.googleOAuth.TokenURL
	if tokenURL == "" {
		tokenURL = defaultGoogleTokenURL
	}

	form := url.Values{}
	form.Set("code", code)
	form.Set("client_id", h.googleOAuth.ClientID)
	form.Set("client_secret", h.googleOAuth.ClientSecret)
	form.Set("redirect_uri", h.googleOAuth.RedirectURL)
	form.Set("grant_type", "authorization_code")

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, tokenURL, strings.NewReader(form.Encode()))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("Accept", "application/json")

	resp, err := h.oauthHTTPClient().Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return "", err
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return "", fmt.Errorf("google token exchange failed with status %d", resp.StatusCode)
	}

	var parsed googleTokenResponse
	if err := json.Unmarshal(body, &parsed); err != nil {
		return "", err
	}
	if strings.TrimSpace(parsed.AccessToken) == "" {
		return "", errors.New("google token response missing access_token")
	}
	return parsed.AccessToken, nil
}

func (h *Handler) fetchGoogleUserInfo(ctx context.Context, accessToken string) (GoogleUserProfile, error) {
	userInfoURL := h.googleOAuth.UserInfoURL
	if userInfoURL == "" {
		userInfoURL = defaultGoogleUserInfoURL
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, userInfoURL, nil)
	if err != nil {
		return GoogleUserProfile{}, err
	}
	req.Header.Set("Authorization", "Bearer "+accessToken)
	req.Header.Set("Accept", "application/json")

	resp, err := h.oauthHTTPClient().Do(req)
	if err != nil {
		return GoogleUserProfile{}, err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return GoogleUserProfile{}, err
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return GoogleUserProfile{}, fmt.Errorf("google userinfo failed with status %d", resp.StatusCode)
	}

	var info googleUserInfoResponse
	if err := json.Unmarshal(body, &info); err != nil {
		return GoogleUserProfile{}, err
	}
	if strings.TrimSpace(info.Sub) == "" || strings.TrimSpace(info.Email) == "" {
		return GoogleUserProfile{}, errors.New("google userinfo missing sub or email")
	}

	return GoogleUserProfile{
		Sub:       info.Sub,
		Email:     info.Email,
		FullName:  info.Name,
		AvatarURL: info.Picture,
	}, nil
}
