// Package state は、状態をインターフェースと型スイッチで表す。
package state

// Status は、このパッケージの外で実装できないように、非公開のメソッドを持つ。
type Status interface{ isStatus() }

type (
	Draft     struct{}
	Submitted struct{}
	Approved  struct{ By string }
	Rejected  struct{ Reason string }

	// あとから足した状態。Label は直し忘れている。
	AwaitingAccounting struct{}
)

func (Draft) isStatus()              {}
func (Submitted) isStatus()          {}
func (Approved) isStatus()           {}
func (Rejected) isStatus()           {}
func (AwaitingAccounting) isStatus() {}

// Label は、状態の表示名を返す。
func Label(s Status) string {
	switch s := s.(type) {
	case Draft:
		return "下書き"
	case Submitted:
		return "提出済み"
	case Approved:
		return "承認済み（" + s.By + "）"
	case Rejected:
		return "差し戻し: " + s.Reason
	default:
		return "不明な状態"
	}
}
