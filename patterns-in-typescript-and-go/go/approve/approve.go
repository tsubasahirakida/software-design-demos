// Package approve は業務の側。必要なインターフェースを、使う側で定義する。
package approve

import "fmt"

// Notifier は、この処理が必要とするものだけを書く。
type Notifier interface {
	Send(to, message string) error
}

func NotifyApproved(n Notifier, reportID, applicantID string) error {
	return n.Send(applicantID, fmt.Sprintf("申請 %s が承認されました", reportID))
}
