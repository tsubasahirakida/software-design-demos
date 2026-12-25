package main

import (
	"fmt"
	"os"
	"strings"

	"example.com/patterns/acme"
	"example.com/patterns/acmemail"
	"example.com/patterns/approve"
	"example.com/patterns/embed"
	"example.com/patterns/items"
	"example.com/patterns/notify"
	"example.com/patterns/route"
	"example.com/patterns/state"
)

func main() {
	lodging := route.Report{Total: 20_000, Categories: []string{"lodging"}}
	fmt.Println("金額で決める:", strings.Join(route.ByAmount(lodging), " → "))
	fmt.Println("費目で決める:", strings.Join(route.ByCategory(lodging), " → "))

	client := &acme.Client{}
	notifier := acmemail.Notifier{Client: client}
	send := notify.WithLogging(notifier.Send, func(line string) { fmt.Println(line) })
	if err := send("sato", "承認されました"); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if err := approve.NotifyApproved(notifier, "1", "sato"); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	for _, line := range client.Delivered {
		fmt.Println(line)
	}

	for id, amount := range items.All([]items.Report{{ID: "1", Amounts: []int{1200, 800}}}) {
		fmt.Printf("申請 %s: %d 円\n", id, amount)
	}

	japanese := embed.JapaneseExporter{}
	fmt.Println("埋め込み: Header =", japanese.Header(), "/ Export =", japanese.Export())
	fmt.Println("足した状態の表示:", state.Label(state.AwaitingAccounting{}))
}
