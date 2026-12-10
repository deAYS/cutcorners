package config

import "testing"

func TestSaveReportsWriteFailure(t *testing.T) {
	err := Save("/nonexistent-dir/app.json", Config{Name: "x"})
	if err == nil {
		t.Fatal("expected error when path is not writable")
	}
}
