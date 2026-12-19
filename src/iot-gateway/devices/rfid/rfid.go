// Package rfid is the RFID reader (push-only): translator + API handler.
package rfid

import (
	"fmt"
	"net/http"
	"time"

	"workflow/iot-gateway/core"
)

type Device struct{}

func init() { core.Register(Device{}) }

func (Device) Adapter() string { return "rfid" }

// Translator: raw reader payload (uid / rfid / card_id) -> standard "absensi_rfid" event.
func (Device) ToStandard(deviceID string, raw map[string]any) (core.StandardUplink, error) {
	uid := core.FirstString(raw, "rfid_id", "uid", "rfid", "card_id")
	if uid == "" {
		return core.StandardUplink{}, fmt.Errorf("missing rfid uid in raw payload")
	}
	return core.StandardUplink{
		Event:     "absensi_rfid",
		DeviceID:  deviceID,
		Payload:   map[string]any{"rfid_id": uid},
		Timestamp: time.Now().Format(time.RFC3339),
	}, nil
}

func (Device) ToDeviceRaw(cmd core.StandardCommand) (map[string]any, error) {
	return map[string]any{"action": cmd.Command, "args": cmd.Params}, nil
}

// API handler: readers of this type post here.
func (d Device) RegisterRoutes(mux *http.ServeMux, gw *core.Gateway) {
	mux.HandleFunc("POST /ingest/rfid/{device_id}", gw.IngestHandler(d))
}
