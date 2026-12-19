package relay

import (
	"testing"

	"workflow/iot-gateway/core"
)

func TestToDeviceRaw(t *testing.T) {
	on, err := (Device{}).ToDeviceRaw(core.StandardCommand{DeviceID: "relay-01", Command: "power_on"})
	if err != nil || on["state"] != 1 {
		t.Fatalf("unexpected power_on: %+v, err=%v", on, err)
	}
	off, err := (Device{}).ToDeviceRaw(core.StandardCommand{DeviceID: "relay-01", Command: "power_off"})
	if err != nil || off["state"] != 0 {
		t.Fatalf("unexpected power_off: %+v, err=%v", off, err)
	}
}
