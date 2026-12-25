package notify

import (
	"errors"
	"slices"
	"testing"
)

func TestDecoratorAndOptions(t *testing.T) {
	var lines []string
	calls := 0
	send := func(to, message string) error {
		calls++
		if calls == 1 {
			return errors.New("接続に失敗")
		}
		lines = append(lines, "本体: "+to+" "+message)
		return nil
	}
	logged := WithLogging(send, func(line string) { lines = append(lines, line) })

	client := NewClient(WithAttempts(3), WithPrefix("[経費] "))
	if err := client.Deliver(logged, "sato", "承認"); err != nil {
		t.Fatal(err)
	}

	want := []string{"送信: sato", "送信: sato", "本体: sato [経費] 承認"}
	if !slices.Equal(lines, want) {
		t.Errorf("got %v, want %v", lines, want)
	}
}
