package core

import (
	"bytes"
	"crypto/subtle"
	"encoding/json"
	"net/http"
	"os"
	"strings"
	"time"
)

// Gateway holds shared config and the logic every device handler reuses.
type Gateway struct {
	DevicesFile string
	ServerURL   string
	Token       string
	client      *http.Client
}

func NewGateway() *Gateway {
	return &Gateway{
		DevicesFile: EnvOr("DEVICES_FILE", "devices.json"),
		ServerURL:   strings.TrimRight(os.Getenv("SERVER_URL"), "/"),
		Token:       os.Getenv("IOT_GATEWAY_TOKEN"),
		client:      &http.Client{Timeout: 8 * time.Second},
	}
}

func (gw *Gateway) LoadDevices() ([]DeviceManifest, error) {
	data, err := os.ReadFile(gw.DevicesFile)
	if err != nil {
		return nil, err
	}
	var list []DeviceManifest
	if err := json.Unmarshal(data, &list); err != nil {
		return nil, err
	}
	return list, nil
}

// FindDevice returns the manifest of a registered device_id (optionally checking the adapter).
func (gw *Gateway) FindDevice(deviceID, adapter string) (*DeviceManifest, bool) {
	list, _ := gw.LoadDevices()
	for i := range list {
		if list[i].DeviceID == deviceID && (adapter == "" || list[i].Adapter == adapter) {
			return &list[i], true
		}
	}
	return nil, false
}

// AuthOK checks the shared gateway token. It fails closed: an empty
// IOT_GATEWAY_TOKEN disables every protected endpoint instead of opening them.
func (gw *Gateway) AuthOK(r *http.Request) bool {
	if gw.Token == "" {
		return false
	}
	got := r.Header.Get("X-GATEWAY-TOKEN")
	return subtle.ConstantTimeCompare([]byte(got), []byte(gw.Token)) == 1
}

// IngestHandler is the shared uplink flow: validate device -> translate -> forward to ERP.
// A device package mounts it on its own route, so each device keeps its own endpoint.
func (gw *Gateway) IngestHandler(dev Device) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !gw.AuthOK(r) {
			WriteJSON(w, http.StatusUnauthorized, map[string]any{"error": "invalid gateway token"})
			return
		}

		deviceID := r.PathValue("device_id")
		if _, ok := gw.FindDevice(deviceID, dev.Adapter()); !ok {
			WriteJSON(w, http.StatusForbidden, map[string]any{"error": "unregistered device_id or mismatched adapter"})
			return
		}

		var raw map[string]any
		if err := json.NewDecoder(r.Body).Decode(&raw); err != nil {
			WriteJSON(w, http.StatusBadRequest, map[string]any{"error": "invalid JSON body"})
			return
		}

		std, err := dev.ToStandard(deviceID, raw)
		if err != nil {
			WriteJSON(w, http.StatusBadRequest, map[string]any{"error": err.Error()})
			return
		}

		if gw.ServerURL == "" {
			WriteJSON(w, http.StatusOK, map[string]any{"standardized": std, "forwarded": false})
			return
		}

		body, _ := json.Marshal(std)
		req, _ := http.NewRequest(http.MethodPost, gw.ServerURL+"/api/v2/iot/gateway/ingest", bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-GATEWAY-TOKEN", gw.Token)

		resp, err := gw.client.Do(req)
		if err != nil {
			WriteJSON(w, http.StatusBadGateway, map[string]any{"error": "failed to reach ERP server"})
			return
		}
		defer resp.Body.Close()

		var serverResp map[string]any
		_ = json.NewDecoder(resp.Body).Decode(&serverResp)
		WriteJSON(w, resp.StatusCode, map[string]any{"forwarded": true, "server_response": serverResp})
	}
}

// DevicesHandler: dynamic discovery. Hides internal LAN target_url from the ERP.
func (gw *Gateway) DevicesHandler(w http.ResponseWriter, r *http.Request) {
	if !gw.AuthOK(r) {
		WriteJSON(w, http.StatusUnauthorized, map[string]any{"error": "invalid gateway token"})
		return
	}
	list, err := gw.LoadDevices()
	if err != nil {
		WriteJSON(w, http.StatusInternalServerError, map[string]any{"error": "failed to load devices.json"})
		return
	}
	for i := range list {
		list[i].TargetURL = ""
	}
	WriteJSON(w, http.StatusOK, map[string]any{"devices": list})
}

// CommandHandler: downlink. Finds the device, picks its translator from the registry, sends raw payload to the LAN device.
func (gw *Gateway) CommandHandler(w http.ResponseWriter, r *http.Request) {
	if !gw.AuthOK(r) {
		WriteJSON(w, http.StatusUnauthorized, map[string]any{"error": "invalid gateway token"})
		return
	}

	var cmd StandardCommand
	if err := json.NewDecoder(r.Body).Decode(&cmd); err != nil {
		WriteJSON(w, http.StatusBadRequest, map[string]any{"error": "invalid command JSON"})
		return
	}

	dev, ok := gw.FindDevice(cmd.DeviceID, "")
	if !ok {
		WriteJSON(w, http.StatusNotFound, map[string]any{"error": "device not found: " + cmd.DeviceID})
		return
	}
	if dev.Mode != "control" {
		WriteJSON(w, http.StatusBadRequest, map[string]any{"error": "device is push-only (no callable actions)"})
		return
	}

	impl, ok := Registry[dev.Adapter]
	if !ok {
		WriteJSON(w, http.StatusBadRequest, map[string]any{"error": "unknown adapter: " + dev.Adapter})
		return
	}

	rawPayload, err := impl.ToDeviceRaw(cmd)
	if err != nil {
		WriteJSON(w, http.StatusBadRequest, map[string]any{"error": err.Error()})
		return
	}

	if dev.TargetURL == "" {
		WriteJSON(w, http.StatusOK, map[string]any{"translated": rawPayload, "dispatched": false})
		return
	}

	body, _ := json.Marshal(rawPayload)
	resp, err := gw.client.Post(dev.TargetURL, "application/json", bytes.NewReader(body))
	if err != nil {
		WriteJSON(w, http.StatusBadGateway, map[string]any{"error": "failed to reach local IoT device"})
		return
	}
	defer resp.Body.Close()
	WriteJSON(w, http.StatusOK, map[string]any{"dispatched": true, "device_status": resp.StatusCode})
}
