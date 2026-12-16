package main

import (
	"bytes"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strings"
	"time"
)

type DeviceAction struct {
	Command string `json:"command"`
	Label   string `json:"label"`
}

type DeviceManifest struct {
	DeviceID  string         `json:"device_id"`
	Name      string         `json:"name"`
	Adapter   string         `json:"adapter"`
	Mode      string         `json:"mode"` // "push" (info only) | "control" (callable actions)
	TargetURL string         `json:"target_url,omitempty"`
	Emits     []string       `json:"emits"`
	Actions   []DeviceAction `json:"actions"`
}

var httpClient = &http.Client{Timeout: 8 * time.Second}

func loadDevices(path string) ([]DeviceManifest, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	var list []DeviceManifest
	if err := json.Unmarshal(data, &list); err != nil {
		return nil, err
	}
	return list, nil
}

func main() {
	port := envOr("PORT", "8090")
	devicesFile := envOr("DEVICES_FILE", "devices.json")
	serverURL := strings.TrimRight(os.Getenv("SERVER_URL"), "/")
	gatewayToken := os.Getenv("IOT_GATEWAY_TOKEN")

	mux := http.NewServeMux()

	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{"status": "ok", "service": "openwrt-iot-gateway"})
	})

	// Dynamic Discovery: Server fetches all registered devices & their capabilities
	mux.HandleFunc("GET /devices", func(w http.ResponseWriter, r *http.Request) {
		if gatewayToken != "" && r.Header.Get("X-GATEWAY-TOKEN") != gatewayToken {
			writeJSON(w, http.StatusUnauthorized, map[string]any{"error": "invalid gateway token"})
			return
		}
		list, err := loadDevices(devicesFile)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]any{"error": "failed to load devices.json"})
			return
		}
		// Strip internal LAN target_url before returning to ERP server
		publicList := make([]DeviceManifest, len(list))
		for i, d := range list {
			d.TargetURL = ""
			publicList[i] = d
		}
		writeJSON(w, http.StatusOK, map[string]any{"devices": publicList})
	})

	// Uplink: Local IoT Device (raw) -> OpenWrt Gateway -> ERP Server (standard)
	mux.HandleFunc("POST /ingest/{adapter}/{device_id}", func(w http.ResponseWriter, r *http.Request) {
		adapterName := r.PathValue("adapter")
		deviceID := r.PathValue("device_id")

		list, _ := loadDevices(devicesFile)
		registered := false
		for _, d := range list {
			if d.DeviceID == deviceID && d.Adapter == adapterName {
				registered = true
				break
			}
		}
		if !registered {
			writeJSON(w, http.StatusForbidden, map[string]any{"error": "unregistered device_id or mismatched adapter"})
			return
		}

		adapter, ok := adapters[adapterName]
		if !ok {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "unknown adapter: " + adapterName})
			return
		}

		var raw map[string]any
		if err := json.NewDecoder(r.Body).Decode(&raw); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "invalid JSON body"})
			return
		}

		std, err := adapter.ToStandard(deviceID, raw)
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": err.Error()})
			return
		}

		if serverURL == "" {
			writeJSON(w, http.StatusOK, map[string]any{"standardized": std, "forwarded": false})
			return
		}

		payloadBytes, _ := json.Marshal(std)
		req, _ := http.NewRequest(http.MethodPost, serverURL+"/api/v2/iot/gateway/ingest", bytes.NewReader(payloadBytes))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-GATEWAY-TOKEN", gatewayToken)

		resp, err := httpClient.Do(req)
		if err != nil {
			writeJSON(w, http.StatusBadGateway, map[string]any{"error": "failed to reach ERP server"})
			return
		}
		defer resp.Body.Close()

		var serverResp map[string]any
		_ = json.NewDecoder(resp.Body).Decode(&serverResp)
		writeJSON(w, resp.StatusCode, map[string]any{"forwarded": true, "server_response": serverResp})
	})

	// Downlink: ERP Server (standard) -> OpenWrt Gateway -> Local IoT Device (raw)
	mux.HandleFunc("POST /command", func(w http.ResponseWriter, r *http.Request) {
		if gatewayToken != "" && r.Header.Get("X-GATEWAY-TOKEN") != gatewayToken {
			writeJSON(w, http.StatusUnauthorized, map[string]any{"error": "invalid gateway token"})
			return
		}

		var cmd StandardCommand
		if err := json.NewDecoder(r.Body).Decode(&cmd); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "invalid command JSON"})
			return
		}

		list, _ := loadDevices(devicesFile)
		var dev *DeviceManifest
		for i := range list {
			if list[i].DeviceID == cmd.DeviceID {
				dev = &list[i]
				break
			}
		}
		if dev == nil {
			writeJSON(w, http.StatusNotFound, map[string]any{"error": "device not found: " + cmd.DeviceID})
			return
		}
		if dev.Mode != "control" {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "device is push-only (no callable actions)"})
			return
		}

		adapter, ok := adapters[dev.Adapter]
		if !ok {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "unknown adapter: " + dev.Adapter})
			return
		}

		rawPayload, err := adapter.ToDeviceRaw(cmd)
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": err.Error()})
			return
		}

		if dev.TargetURL == "" {
			writeJSON(w, http.StatusOK, map[string]any{"translated": rawPayload, "dispatched": false})
			return
		}

		bodyBytes, _ := json.Marshal(rawPayload)
		resp, err := httpClient.Post(dev.TargetURL, "application/json", bytes.NewReader(bodyBytes))
		if err != nil {
			writeJSON(w, http.StatusBadGateway, map[string]any{"error": "failed to reach local IoT device"})
			return
		}
		defer resp.Body.Close()
		writeJSON(w, http.StatusOK, map[string]any{"dispatched": true, "device_status": resp.StatusCode})
	})

	log.Printf("OpenWrt IoT Gateway listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, mux))
}

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func writeJSON(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(data)
}
