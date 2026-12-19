// Package relay is the power relay / switch (control): translator + API handler.
package relay

import (
	"net/http"
	"time"

	"workflow/iot-gateway/core"
)

type Device struct{}

func init() { core.Register(Device{}) }

func (Device) Adapter() string { return "relay" }

// Translator (uplink): relay status report -> standard "heartbeat" event.
func (Device) ToStandard(deviceID string, raw map[string]any) (core.StandardUplink, error) {
	return core.StandardUplink{
		Event:     "heartbeat",
		DeviceID:  deviceID,
		Payload:   raw,
		Timestamp: time.Now().Format(time.RFC3339),
	}, nil
}

// Translator (downlink): standard power commands -> raw relay state (1 / 0).
func (Device) ToDeviceRaw(cmd core.StandardCommand) (map[string]any, error) {
	switch cmd.Command {
	case "power_on":
		return map[string]any{"state": 1}, nil
	case "power_off":
		return map[string]any{"state": 0}, nil
	default:
		return map[string]any{"cmd": cmd.Command, "params": cmd.Params}, nil
	}
}

// API handler: relay reports its status here (commands come in via the shared POST /command).
func (d Device) RegisterRoutes(mux *http.ServeMux, gw *core.Gateway) {
	mux.HandleFunc("POST /ingest/relay/{device_id}", gw.IngestHandler(d))
}
