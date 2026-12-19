// Package colorsensor is the warehouse color sensor (push-only): translator + API handler.
package colorsensor

import (
	"fmt"
	"net/http"
	"strings"
	"time"

	"workflow/iot-gateway/core"
)

type Device struct{}

func init() { core.Register(Device{}) }

func (Device) Adapter() string { return "color_sensor" }

// Translator: raw sensor payload (color / detected / c) -> standard "warehouse_color" event.
func (Device) ToStandard(deviceID string, raw map[string]any) (core.StandardUplink, error) {
	color := strings.ToLower(core.FirstString(raw, "color", "detected", "c"))
	if color == "" {
		return core.StandardUplink{}, fmt.Errorf("missing color in raw payload")
	}
	return core.StandardUplink{
		Event:     "warehouse_color",
		DeviceID:  deviceID,
		Payload:   map[string]any{"color": color},
		Timestamp: time.Now().Format(time.RFC3339),
	}, nil
}

func (Device) ToDeviceRaw(cmd core.StandardCommand) (map[string]any, error) {
	return map[string]any{"cmd": cmd.Command}, nil
}

// API handler: sensors of this type post here.
func (d Device) RegisterRoutes(mux *http.ServeMux, gw *core.Gateway) {
	mux.HandleFunc("POST /ingest/color_sensor/{device_id}", gw.IngestHandler(d))
}
