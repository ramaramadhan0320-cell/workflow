package colorsensor

import "testing"

func TestToStandard(t *testing.T) {
	got, err := (Device{}).ToStandard("color-01", map[string]any{"detected": "UNGU"})
	if err != nil || got.Event != "warehouse_color" || got.Payload["color"] != "ungu" {
		t.Fatalf("unexpected translation: %+v, err=%v", got, err)
	}
	if _, err := (Device{}).ToStandard("color-01", map[string]any{}); err == nil {
		t.Fatal("expected error when color is missing")
	}
}
