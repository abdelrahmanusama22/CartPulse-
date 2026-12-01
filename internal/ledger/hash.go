package ledger

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"sort"
	"strings"
	"time"
)

const canonicalTimeLayout = "2006-01-02T15:04:05.000000Z"

// NormalizeTimestamp converts a timestamp to UTC at PostgreSQL TIMESTAMPTZ microsecond precision.
func NormalizeTimestamp(t time.Time) time.Time {
	return t.UTC().Truncate(time.Microsecond)
}

// FormatTimestampUTC renders a normalized timestamp with fixed 6-digit microsecond precision.
func FormatTimestampUTC(t time.Time) string {
	return NormalizeTimestamp(t).Format(canonicalTimeLayout)
}

// ComputeOrderHash hashes the canonical, deterministic immutable snapshot of an order.
func ComputeOrderHash(snapshot OrderSnapshot) string {
	items := make([]OrderSnapshotItem, len(snapshot.Items))
	copy(items, snapshot.Items)

	sort.Slice(items, func(i, j int) bool {
		if items[i].VariantID != items[j].VariantID {
			return items[i].VariantID < items[j].VariantID
		}
		if items[i].SKU != items[j].SKU {
			return items[i].SKU < items[j].SKU
		}
		if items[i].Quantity != items[j].Quantity {
			return items[i].Quantity < items[j].Quantity
		}
		if items[i].UnitPriceMinor != items[j].UnitPriceMinor {
			return items[i].UnitPriceMinor < items[j].UnitPriceMinor
		}
		return items[i].LineTotalMinor < items[j].LineTotalMinor
	})

	currency := strings.ToUpper(strings.TrimSpace(snapshot.Currency))
	if currency == "" {
		currency = DefaultCurrency
	}

	canonical := OrderSnapshot{
		OrderID:       strings.TrimSpace(snapshot.OrderID),
		OrderNumber:   strings.TrimSpace(snapshot.OrderNumber),
		Email:         strings.ToLower(strings.TrimSpace(snapshot.Email)),
		Currency:      currency,
		SubtotalMinor: snapshot.SubtotalMinor,
		DiscountMinor: snapshot.DiscountMinor,
		ShippingMinor: snapshot.ShippingMinor,
		TotalMinor:    snapshot.TotalMinor,
		PaymentMethod: strings.ToLower(strings.TrimSpace(snapshot.PaymentMethod)),
		Items:         items,
	}

	raw, _ := json.Marshal(canonical)
	sum := sha256.Sum256(raw)
	return hex.EncodeToString(sum[:])
}

// ComputeBlockHash computes the SHA-256 hash chaining this block to the previous block.
func ComputeBlockHash(blockIndex int64, orderID, orderHash string, recordedAt time.Time, previousHash string) string {
	payload := fmt.Sprintf(
		"%d|%s|%s|%s|%s",
		blockIndex,
		strings.TrimSpace(orderID),
		strings.TrimSpace(orderHash),
		FormatTimestampUTC(recordedAt),
		strings.TrimSpace(previousHash),
	)
	sum := sha256.Sum256([]byte(payload))
	return hex.EncodeToString(sum[:])
}

// SignBlockHash computes an HMAC-SHA256 hex digest using the server-only signing secret.
func SignBlockHash(blockHash, secret string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = mac.Write([]byte(strings.TrimSpace(blockHash)))
	return hex.EncodeToString(mac.Sum(nil))
}

// VerifyHMAC performs a constant-time HMAC-SHA256 signature verification.
func VerifyHMAC(blockHash, signatureHex, secret string) bool {
	expected := SignBlockHash(blockHash, secret)
	provided := strings.ToLower(strings.TrimSpace(signatureHex))
	if len(provided) != len(expected) {
		return false
	}
	return hmac.Equal([]byte(expected), []byte(provided))
}
