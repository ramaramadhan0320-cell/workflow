package main

import (
	"fmt"
	"strings"
	"time"
)

type StandardUplink struct {
	Event     string         `json:"event"`
	DeviceID  string         `json:"device_id"`
	Payload   map[string]any `json:"payload"`
	Timestamp string         `json:"timestamp"`
}

type StandardCommand struct {
	DeviceID string         `json:"device_id"`
	Command  string         `json:"command"`
	Params   map[string]any `json:"params,omitempty"`
}

// Adapter translates between raw device-specific payloads and the ERP standard format.
type Adapter interface {
	ToStandard(deviceID string, raw map[string]any) (StandardUplink, error)
	ToDeviceRaw(cmd StandardCommand) (map[string]any, error)
}

var adapters = map[string]Adapter{
	"rfid":         RfidAdapter{},
	"color_sensor": ColorSensorAdapter{},
	"relay":        RelayAdapter{},
}

// RfidAdapter normalizes raw RFID reader payloads (uid / rfid / card_id).
type RfidAdapter struct{}

func (RfidAdapter) ToStandard(deviceID string, raw map[string]any) (StandardUplink, error) {
	uid := firstString(raw, "rfid_id", "uid", "rfid", "card_id")
	if uid == "" {
		return StandardUplink{}, fmt.Errorf("missing rfid uid in raw payload")
	}
	return StandardUplink{
		Event:     "absensi_rfid",
		DeviceID:  deviceID,
		Payload:   map[string]any{"rfid_id": uid},
		Timestamp: time.Now().Format(time.RFC3339),
	}, nil
}

func (RfidAdapter) ToDeviceRaw(cmd StandardCommand) (map[string]any, error) {
	return map[string]any{"action": cmd.Command, "args": cmd.Params}, nil
}

// ColorSensorAdapter normalizes raw color sensor payloads (color / detected / c).
type ColorSensorAdapter struct{}

func (ColorSensorAdapter) ToStandard(deviceID string, raw map[string]any) (StandardUplink, error) {
	color := strings.ToLower(firstString(raw, "color", "detected", "c"))
	if color == "" {
		return StandardUplink{}, fmt.Errorf("missing color in raw payload")
	}
	return StandardUplink{
		Event:     "warehouse_color",
		DeviceID:  deviceID,
		Payload:   map[string]any{"color": color},
		Timestamp: time.Now().Format(time.RFC3339),
	}, nil
}

func (ColorSensorAdapter) ToDeviceRaw(cmd StandardCommand) (map[string]any, error) {
	return map[string]any{"cmd": cmd.Command}, nil
}

// RelayAdapter translates standard power commands into raw relay state (1/0).
type RelayAdapter struct{}

func (RelayAdapter) ToStandard(deviceID string, raw map[string]any) (StandardUplink, error) {
	return StandardUplink{
		Event:     "heartbeat",
		DeviceID:  deviceID,
		Payload:   raw,
		Timestamp: time.Now().Format(time.RFC3339),
	}, nil
}

func (RelayAdapter) ToDeviceRaw(cmd StandardCommand) (map[string]any, error) {
	switch cmd.Command {
	case "power_on":
		return map[string]any{"state": 1}, nil
	case "power_off":
		return map[string]any{"state": 0}, nil
	default:
		return map[string]any{"cmd": cmd.Command, "params": cmd.Params}, nil
	}
}

func firstString(m map[string]any, keys ...string) string {
	for _, k := range keys {
		if v, ok := m[k]; ok && v != nil {
			s := strings.TrimSpace(fmt.Sprint(v))
			if s != "" {
				return s
			}
		}
	}
	return ""
}
