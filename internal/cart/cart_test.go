package cart

import "testing"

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
