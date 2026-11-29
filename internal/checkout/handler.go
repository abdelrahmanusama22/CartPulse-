package checkout

import (
	"context"
	"errors"
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"

	"vayro/backend/internal/cart"
	"vayro/backend/internal/discounts"
	"vayro/backend/internal/identity"
	httpserver "vayro/backend/internal/platform/http"
)

type CustomerAuthenticator interface {
	AuthenticateCustomer(ctx context.Context, rawToken string) (identity.Principal, error)
}

type Handler struct {
	service      *Service
	customerAuth CustomerAuthenticator
}

func NewHandler(service *Service, customerAuth CustomerAuthenticator) *Handler {
	return &Handler{
		service:      service,
		customerAuth: customerAuth,
	}
}

type placeOrderRequest struct {
	Email         string `json:"email"`
	FirstName     string `json:"first_name"`
	LastName      string `json:"last_name"`
	AddressLine1  string `json:"address_line1"`
	AddressLine2  string `json:"address_line2"`
	City          string `json:"city"`
	PostalCode    string `json:"postal_code"`
	Country       string `json:"country"`
	Phone         string `json:"phone"`
	PaymentMethod string `json:"payment_method"`
	DiscountCode  string `json:"discount_code"`
}

func (h *Handler) PlaceOrder(c *gin.Context) {
	var req placeOrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	var owner cart.Owner
	if guestToken, err := c.Cookie(cart.CookieGuestCart); err == nil {
		owner.GuestToken = guestToken
	}
	if h.customerAuth != nil {
		if rawSess, err := c.Cookie(identity.CookieCustomerSession); err == nil && rawSess != "" {
			if p, err := h.customerAuth.AuthenticateCustomer(c.Request.Context(), rawSess); err == nil {
				owner.UserID = p.User.ID
			}
		}
	}

	detail, replayed, err := h.service.PlaceOrder(c.Request.Context(), PlaceOrderInput{
		Owner:          owner,
		IdempotencyKey: c.GetHeader("Idempotency-Key"),
		Email:          req.Email,
		FirstName:      req.FirstName,
		LastName:       req.LastName,
		AddressLine1:   req.AddressLine1,
		AddressLine2:   req.AddressLine2,
		City:           req.City,
		PostalCode:     req.PostalCode,
		Country:        req.Country,
		Phone:          req.Phone,
		PaymentMethod:  req.PaymentMethod,
		DiscountCode:   req.DiscountCode,
	})
	if err != nil {
		writeCheckoutError(c, err)
		return
	}

	status := http.StatusCreated
	if replayed {
		status = http.StatusOK
	}
	c.JSON(status, detail)
}

func writeCheckoutError(c *gin.Context, err error) {
	var valErr *ValidationError
	if errors.As(err, &valErr) {
		httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Please check the highlighted checkout fields.", valErr.Fields)
		return
	}
	var stockErr *StockConflictError
	if errors.As(err, &stockErr) {
		msg := fmt.Sprintf("%s (%s) only has %d left in stock.", stockErr.ProductName, stockErr.SKU, stockErr.Available)
		httpserver.WriteError(c, http.StatusConflict, "INSUFFICIENT_STOCK", msg)
		return
	}
	var minErr *discounts.MinOrderError
	if errors.As(err, &minErr) {
		httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "MIN_ORDER_NOT_MET", minErr.Error(), map[string]string{
			"discount_code": minErr.Error(),
		})
		return
	}
	switch {
	case errors.Is(err, ErrCODDisabled):
		httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "COD_DISABLED", "Cash on delivery is currently unavailable. Please pay by card.", map[string]string{
			"payment_method": "Cash on delivery is currently disabled.",
		})
	case errors.Is(err, ErrEmptyCart):
		httpserver.WriteError(c, http.StatusUnprocessableEntity, "EMPTY_CART", "Your shopping bag is empty.")
	case errors.Is(err, ErrInsufficientStock):
		httpserver.WriteError(c, http.StatusConflict, "INSUFFICIENT_STOCK", "One or more items in your bag are out of stock.")
	case errors.Is(err, ErrItemUnavailable):
		httpserver.WriteError(c, http.StatusConflict, "ITEM_UNAVAILABLE", "One or more items in your bag are no longer available.")
	case errors.Is(err, ErrInvalidPromoCode), errors.Is(err, discounts.ErrDiscountNotFound):
		httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "INVALID_DISCOUNT", "Discount code not found.", map[string]string{
			"discount_code": "Discount code not found.",
		})
	case errors.Is(err, discounts.ErrDiscountInactive):
		httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "DISCOUNT_INACTIVE", "This discount code is currently paused.", map[string]string{
			"discount_code": "This discount code is currently paused.",
		})
	case errors.Is(err, discounts.ErrDiscountExhausted):
		httpserver.WriteError(c, http.StatusConflict, "DISCOUNT_EXHAUSTED", "This discount code has reached its usage limit.")
	default:
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Checkout could not be completed.")
	}
}
