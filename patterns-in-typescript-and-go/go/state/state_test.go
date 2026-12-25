package state

import "testing"

// 直し忘れは、この状態を確かめるテストを書かないと気づけない。
func TestForgottenStatus(t *testing.T) {
	if got := Label(AwaitingAccounting{}); got != "不明な状態" {
		t.Errorf("got %q", got)
	}
}
