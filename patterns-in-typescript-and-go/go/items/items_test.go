package items

import "testing"

func TestAll(t *testing.T) {
	reports := []Report{{ID: "1", Amounts: []int{1200, 800}}}

	total := 0
	for _, amount := range All(reports) {
		total += amount
	}

	if total != 2000 {
		t.Errorf("got %d", total)
	}
}
