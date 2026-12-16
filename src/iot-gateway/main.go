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

var httpClient = &http.Client{Timeout: 8 * time.Second}

func main() {
	port := envOr("PORT", "8090")
	serverURL := strings.TrimRight(os.Getenv("SERVER_URL"), "/")
	gatewayToken := os.Getenv("IOT_GATEWAY_TOKEN")

	mux := http.NewServeMux()

	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{"status": "ok", "service": "openwrt-iot-gateway"})
	})

	// Uplink: Local IoT Device (raw) -> OpenWrt Gateway -> ERP Server (standard)
	mux.HandleFunc("POST /ingest/{adapter}/{device_id}", func(w http.ResponseWriter, r *http.Request) {
		adapterName := r.PathValue("adapter")
		deviceID := r.PathValue("device_id")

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

		adapterName := firstString(cmd.Params, "adapter")
		if adapterName == "" {
			adapterName = "relay"
		}
		adapter, ok := adapters[adapterName]
		if !ok {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": "unknown adapter: " + adapterName})
			return
		}

		rawPayload, err := adapter.ToDeviceRaw(cmd)
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"error": err.Error()})
			return
		}

		targetURL := firstString(cmd.Params, "target_url")
		if targetURL == "" {
			writeJSON(w, http.StatusOK, map[string]any{"translated": rawPayload, "dispatched": false})
			return
		}

		bodyBytes, _ := json.Marshal(rawPayload)
		resp, err := httpClient.Post(targetURL, "application/json", bytes.NewReader(bodyBytes))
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
