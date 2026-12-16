package main

import "testing"

func TestAdapters(t *testing.T) {
	rfid, err := (RfidAdapter{}).ToStandard("rfid-01", map[string]any{"uid": "04A2B91C88"})
	if err != nil || rfid.Event != "absensi_rfid" || rfid.Payload["rfid_id"] != "04A2B91C88" {
		t.Fatalf("unexpected rfid translation: %+v, err=%v", rfid, err)
	}

	color, err := (ColorSensorAdapter{}).ToStandard("color-01", map[string]any{"detected": "UNGU"})
	if err != nil || color.Event != "warehouse_color" || color.Payload["color"] != "ungu" {
		t.Fatalf("unexpected color translation: %+v, err=%v", color, err)
	}

	raw, err := (RelayAdapter{}).ToDeviceRaw(StandardCommand{DeviceID: "relay-01", Command: "power_on"})
	if err != nil || raw["state"] != 1 {
		t.Fatalf("unexpected relay raw command: %+v, err=%v", raw, err)
	}
}
