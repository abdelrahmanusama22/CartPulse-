package inventory

import (
	"errors"
	"testing"
)

func TestComputeStockTransition(t *testing.T) {
	deltaPlus := int32(10)
	target, delta, err := computeStockTransition(20, 5, &deltaPlus, nil)
	if err != nil || target != 30 || delta != 10 {
		t.Fatalf("delta +10: got target=%d delta=%d err=%v", target, delta, err)
	}

	// Cannot reduce on_hand below reserved (reserved=5, current=8, delta=-5 -> 3 < 5)
	deltaTooLow := int32(-5)
	if _, _, err := computeStockTransition(8, 5, &deltaTooLow, nil); !errors.Is(err, ErrInsufficientStock) {
		t.Fatalf("expected ErrInsufficientStock, got %v", err)
	}

	// set_on_hand exact transition
	setVal := int32(12)
	target, delta, err = computeStockTransition(20, 5, nil, &setVal)
	if err != nil || target != 12 || delta != -8 {
		t.Fatalf("set_on_hand 12: got target=%d delta=%d err=%v", target, delta, err)
	}

	// Zero delta rejected
	zero := int32(0)
	if _, _, err := computeStockTransition(10, 0, &zero, nil); !errors.Is(err, ErrZeroAdjustment) {
		t.Fatalf("expected ErrZeroAdjustment, got %v", err)
	}
}
