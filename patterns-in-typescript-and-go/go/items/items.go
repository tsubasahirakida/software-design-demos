// Package items は、Iterator の例。
package items

import "iter"

type Report struct {
	ID      string
	Amounts []int
}

// All は、申請の ID と金額を1件ずつ返すイテレータ。
func All(reports []Report) iter.Seq2[string, int] {
	return func(yield func(string, int) bool) {
		for _, report := range reports {
			for _, amount := range report.Amounts {
				if !yield(report.ID, amount) {
					return
				}
			}
		}
	}
}
