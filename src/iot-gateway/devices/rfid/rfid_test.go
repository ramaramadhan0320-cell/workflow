package rfid

import "testing"

func TestToStandard(t *testing.T) {
	got, err := (Device{}).ToStandard("rfid-01", map[string]any{"uid": "04A2B91C88"})
	if err != nil || got.Event != "absensi_rfid" || got.Payload["rfid_id"] != "04A2B91C88" {
		t.Fatalf("unexpected translation: %+v, err=%v", got, err)
	}
	if _, err := (Device{}).ToStandard("rfid-01", map[string]any{}); err == nil {
		t.Fatal("expected error when uid is missing")
	}
}
