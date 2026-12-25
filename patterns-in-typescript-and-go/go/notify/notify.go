// Package notify は、Decorator と Functional Options の例。
package notify

type Send func(to, message string) error

// WithLogging は Decorator。関数を受け取って、関数を返す。
func WithLogging(send Send, log func(string)) Send {
	return func(to, message string) error {
		log("送信: " + to)
		return send(to, message)
	}
}

type Client struct {
	attempts int
	prefix   string
}

// Option は、Client の設定を1つ変える関数。
type Option func(*Client)

func WithAttempts(n int) Option {
	return func(c *Client) { c.attempts = n }
}

func WithPrefix(prefix string) Option {
	return func(c *Client) { c.prefix = prefix }
}

// NewClient は、既定値を用意してから、渡された Option を順に当てる。
func NewClient(options ...Option) *Client {
	c := &Client{attempts: 1}
	for _, option := range options {
		option(c)
	}
	return c
}

func (c *Client) Deliver(send Send, to, message string) error {
	var err error
	for range c.attempts {
		if err = send(to, c.prefix+message); err == nil {
			return nil
		}
	}
	return err
}
