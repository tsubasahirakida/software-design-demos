// Package acmemail は Adapter。approve.Notifier の形に合わせる。
package acmemail

import (
	"errors"

	"example.com/patterns/acme"
)

var ErrRefused = errors.New("メールを送れませんでした")

// implements の宣言はない。Send を持つだけで Notifier になる。
type Notifier struct {
	Client *acme.Client
}

func (n Notifier) Send(to, message string) error {
	if !n.Client.Deliver(to+"@example.com", message) {
		return ErrRefused
	}
	return nil
}
