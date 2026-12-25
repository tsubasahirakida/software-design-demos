package acmemail

import (
	"testing"

	"example.com/patterns/acme"
	"example.com/patterns/approve"
)

func TestAdapter(t *testing.T) {
	client := &acme.Client{}

	if err := approve.NotifyApproved(Notifier{Client: client}, "1", "sato"); err != nil {
		t.Fatal(err)
	}

	want := "sato@example.com: 申請 1 が承認されました"
	if len(client.Delivered) != 1 || client.Delivered[0] != want {
		t.Errorf("got %v", client.Delivered)
	}
}
