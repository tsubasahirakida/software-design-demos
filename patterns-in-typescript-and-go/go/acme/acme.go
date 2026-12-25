// Package acme は、外のメール送信 SDK のつもりの偽物。
package acme

import "strings"

type Client struct {
	Delivered []string
}

func (c *Client) Deliver(address, body string) (ok bool) {
	c.Delivered = append(c.Delivered, address+": "+body)
	return strings.Contains(address, "@")
}
