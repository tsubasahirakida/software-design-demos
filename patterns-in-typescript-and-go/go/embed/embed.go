// Package embed は、埋め込みが継承ではないことを確かめる。
package embed

type Exporter struct{}

func (e Exporter) Header() string { return "id,total" }

// Export は、埋め込んだ側の Header ではなく、自分の Header を呼ぶ。
func (e Exporter) Export() string { return e.Header() }

type JapaneseExporter struct {
	Exporter
}

func (j JapaneseExporter) Header() string { return "番号,合計" }
