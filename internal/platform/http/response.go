package httpserver

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

type ErrorDetail struct {
	Code      string            `json:"code"`
	Message   string            `json:"message"`
	Fields    map[string]string `json:"fields,omitempty"`
	RequestID string            `json:"request_id"`
}

type ErrorResponse struct {
	Error ErrorDetail `json:"error"`
}

type Pagination struct {
	NextCursor *string `json:"next_cursor"`
	HasMore    bool    `json:"has_more"`
}

type ListResponse struct {
	Data       any `json:"data"`
	Pagination any `json:"pagination"`
}

func WriteError(c *gin.Context, status int, code, message string) {
	WriteFieldError(c, status, code, message, nil)
}

func WriteFieldError(c *gin.Context, status int, code, message string, fields map[string]string) {
	c.AbortWithStatusJSON(status, ErrorResponse{Error: ErrorDetail{
		Code:      code,
		Message:   message,
		Fields:    fields,
		RequestID: c.GetString("request_id"),
	}})
}

func WriteList(c *gin.Context, data any, pagination any) {
	c.JSON(http.StatusOK, ListResponse{
		Data:       data,
		Pagination: pagination,
	})
}
