package route

import (
	"slices"
	"testing"
)

func TestStrategy(t *testing.T) {
	lodging := Report{Total: 20_000, Categories: []string{"lodging"}}

	tests := []struct {
		name     string
		strategy Strategy
		want     []string
	}{
		{"金額", ByAmount, []string{"manager"}},
		{"費目", ByCategory, []string{"manager", "accounting"}},
	}
	for _, tt := range tests {
		if got := tt.strategy(lodging); !slices.Equal(got, tt.want) {
			t.Errorf("%s: got %v, want %v", tt.name, got, tt.want)
		}
	}
}
