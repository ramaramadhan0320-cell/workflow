package core

import "net/http"

// StandardUplink is the payload format the ERP server understands.
type StandardUplink struct {
	Event     string         `json:"event"`
	DeviceID  string         `json:"device_id"`
	Payload   map[string]any `json:"payload"`
	Timestamp string         `json:"timestamp"`
}

// StandardCommand is the command format the ERP server sends to the gateway.
type StandardCommand struct {
	DeviceID string         `json:"device_id"`
	Command  string         `json:"command"`
	Params   map[string]any `json:"params,omitempty"`
}

type DeviceAction struct {
	Command string `json:"command"`
	Label   string `json:"label"`
}

// DeviceManifest is one entry of devices.json.
type DeviceManifest struct {
	DeviceID  string         `json:"device_id"`
	Name      string         `json:"name"`
	Adapter   string         `json:"adapter"`
	Mode      string         `json:"mode"` // "push" (info only) | "control" (callable actions)
	TargetURL string         `json:"target_url,omitempty"`
	Emits     []string       `json:"emits"`
	Actions   []DeviceAction `json:"actions"`
}

// Device is one IoT type. Each type lives in its own folder (devices/<name>/)
// with its own translator (ToStandard / ToDeviceRaw) and its own API routes.
type Device interface {
	Adapter() string
	ToStandard(deviceID string, raw map[string]any) (StandardUplink, error)
	ToDeviceRaw(cmd StandardCommand) (map[string]any, error)
	RegisterRoutes(mux *http.ServeMux, gw *Gateway)
}
