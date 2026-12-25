package embed

import "testing"

func TestEmbeddingIsNotInheritance(t *testing.T) {
	j := JapaneseExporter{}

	if got := j.Header(); got != "番号,合計" {
		t.Errorf("Header: got %q", got)
	}
	if got := j.Export(); got != "id,total" {
		t.Errorf("Export: got %q", got)
	}
}
