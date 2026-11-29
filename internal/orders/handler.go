package orders

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"vayro/backend/internal/identity"
	httpserver "vayro/backend/internal/platform/http"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

type updateOrderStatusRequest struct {
	FulfillmentStatus string `json:"fulfillment_status"`
	PaymentStatus     string `json:"payment_status"`
	Note              string `json:"note"`
}

func (h *Handler) GetStorefrontOrder(c *gin.Context) {
	detail, err := h.service.GetByNumber(c.Request.Context(), c.Param("order_number"))
	if errors.Is(err, ErrOrderNotFound) {
		httpserver.WriteError(c, http.StatusNotFound, "NOT_FOUND", "Order not found.")
		return
	}
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load order.")
		return
	}
	c.JSON(http.StatusOK, detail)
}

func (h *Handler) ListAccountOrders(c *gin.Context) {
	principal, ok := identity.PrincipalFromContext(c)
	if !ok {
		httpserver.WriteError(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.")
		return
	}
	items, err := h.service.ListByUserID(c.Request.Context(), principal.User.ID)
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load your orders.")
		return
	}
	httpserver.WriteList(c, items, httpserver.Pagination{NextCursor: nil, HasMore: false})
}

func (h *Handler) ListAdminOrders(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))

	res, err := h.service.ListAdminOrders(c.Request.Context(), AdminOrderFilter{
		Status: c.DefaultQuery("status", "all"),
		Search: c.Query("search"),
		Page:   int32(page),
		Limit:  int32(limit),
	})
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load orders.")
		return
	}
	c.JSON(http.StatusOK, res)
}

func (h *Handler) GetAdminOrder(c *gin.Context) {
	detail, err := h.service.GetByID(c.Request.Context(), c.Param("id"))
	if errors.Is(err, ErrOrderNotFound) {
		httpserver.WriteError(c, http.StatusNotFound, "NOT_FOUND", "Order not found.")
		return
	}
	if err != nil {
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load order details.")
		return
	}
	c.JSON(http.StatusOK, detail)
}

func (h *Handler) UpdateAdminOrderStatus(c *gin.Context) {
	var req updateOrderStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpserver.WriteError(c, http.StatusBadRequest, "INVALID_JSON", "Malformed JSON request body.")
		return
	}

	actorID := ""
	if p, ok := identity.PrincipalFromContext(c); ok {
		actorID = p.User.ID
	}

	detail, err := h.service.UpdateOrderStatus(c.Request.Context(), UpdateOrderStatusInput{
		OrderID:           c.Param("id"),
		FulfillmentStatus: req.FulfillmentStatus,
		PaymentStatus:     req.PaymentStatus,
		Note:              req.Note,
		ActorUserID:       actorID,
	})
	if err != nil {
		var valErr *ValidationError
		if errors.As(err, &valErr) {
			httpserver.WriteFieldError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Invalid order status update.", valErr.Fields)
			return
		}
		if errors.Is(err, ErrOrderNotFound) {
			httpserver.WriteError(c, http.StatusNotFound, "NOT_FOUND", "Order not found.")
			return
		}
		httpserver.WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to update order status.")
		return
	}
	c.JSON(http.StatusOK, detail)
}
