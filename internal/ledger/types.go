package ledger

import (
	"errors"
	"time"
)

const (
	GenesisHash           = "GENESIS"
	AdvisoryLockKey int64 = 84290101
	DefaultCurrency       = "EGP"

	StatusVerified             = "VERIFIED"
	StatusOrderDataTampered    = "ORDER_DATA_TAMPERED"
	StatusBlockHashMismatch    = "BLOCK_HASH_MISMATCH"
	StatusHMACSignatureInvalid = "HMAC_SIGNATURE_INVALID"
	StatusChainLinkBroken      = "CHAIN_LINK_BROKEN"
	StatusUnrecorded           = "UNRECORDED"
)

var (
	ErrOrderNotFound = errors.New("order not found")
	ErrBlockNotFound = errors.New("ledger block not found")
)

type OrderSnapshotItem struct {
	VariantID      string `json:"variant_id"`
	SKU            string `json:"sku"`
	Quantity       int32  `json:"quantity"`
	UnitPriceMinor int64  `json:"unit_price_minor"`
	LineTotalMinor int64  `json:"line_total_minor"`
}

// OrderSnapshot contains strictly immutable fields captured at checkout.
// Mutable lifecycle columns (fulfillment_status, payment_status, updated_at) are intentionally excluded.
type OrderSnapshot struct {
	OrderID       string              `json:"order_id"`
	OrderNumber   string              `json:"order_number"`
	Email         string              `json:"email"`
	Currency      string              `json:"currency"`
	SubtotalMinor int64               `json:"subtotal_minor"`
	DiscountMinor int64               `json:"discount_minor"`
	ShippingMinor int64               `json:"shipping_minor"`
	TotalMinor    int64               `json:"total_minor"`
	PaymentMethod string              `json:"payment_method"`
	Items         []OrderSnapshotItem `json:"items"`
}

type Block struct {
	BlockIndex    int64     `json:"block_index"`
	OrderID       string    `json:"order_id"`
	OrderNumber   string    `json:"order_number"`
	OrderHash     string    `json:"order_hash"`
	RecordedAt    time.Time `json:"recorded_at"`
	PreviousHash  string    `json:"previous_hash"`
	BlockHash     string    `json:"block_hash"`
	HMACSignature string    `json:"hmac_signature"`
}

type OrderVerificationResult struct {
	Verified          bool       `json:"verified"`
	Status            string     `json:"status"`
	Reason            string     `json:"reason"`
	BlockIndex        int64      `json:"block_index"`
	OrderID           string     `json:"order_id"`
	OrderNumber       string     `json:"order_number"`
	RecordedAt        *time.Time `json:"recorded_at,omitempty"`
	OrderHash         string     `json:"order_hash"`
	ExpectedOrderHash string     `json:"expected_order_hash"`
	PreviousHash      string     `json:"previous_hash"`
	BlockHash         string     `json:"block_hash"`
	HMACValid         bool       `json:"hmac_valid"`
	ChainLinkValid    bool       `json:"chain_link_valid"`
}

type TamperedBlockInfo struct {
	BlockIndex  int64  `json:"block_index"`
	OrderID     string `json:"order_id"`
	OrderNumber string `json:"order_number"`
	Status      string `json:"status"`
	Reason      string `json:"reason"`
}

type ChainBlockSummary struct {
	BlockIndex   int64     `json:"block_index"`
	OrderID      string    `json:"order_id"`
	OrderNumber  string    `json:"order_number"`
	RecordedAt   time.Time `json:"recorded_at"`
	PreviousHash string    `json:"previous_hash"`
	BlockHash    string    `json:"block_hash"`
	Verified     bool      `json:"verified"`
	Status       string    `json:"status"`
	Reason       string    `json:"reason,omitempty"`
}

type ChainVerificationResult struct {
	Valid          bool                `json:"valid"`
	TotalBlocks    int                 `json:"total_blocks"`
	VerifiedBlocks int                 `json:"verified_blocks"`
	TamperedBlocks []TamperedBlockInfo `json:"tampered_blocks"`
	Blocks         []ChainBlockSummary `json:"blocks"`
}
