// Package route は、承認の経路の決め方（Strategy）を扱う。
package route

import "slices"

type Report struct {
	Total      int
	Categories []string
}

// Strategy は、経路の決め方。関数の型で書ける。
type Strategy func(Report) []string

func ByAmount(r Report) []string {
	if r.Total >= 100_000 {
		return []string{"manager", "accounting"}
	}
	return []string{"manager"}
}

func ByCategory(r Report) []string {
	if slices.Contains(r.Categories, "lodging") {
		return []string{"manager", "accounting"}
	}
	return []string{"manager"}
}
