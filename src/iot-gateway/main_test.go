package main

import (
	"testing"

	"workflow/iot-gateway/core"
)

func TestRegistryHasAllDeviceTypes(t *testing.T) {
	for _, name := range []string{"rfid", "color_sensor", "relay"} {
		if _, ok := core.Registry[name]; !ok {
			t.Fatalf("device type %q is not registered", name)
		}
	}
}
