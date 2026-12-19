package main

import (
	"log"
	"net/http"

	"workflow/iot-gateway/core"

	// Each IoT type is its own package; importing it registers it.
	_ "workflow/iot-gateway/devices/colorsensor"
	_ "workflow/iot-gateway/devices/relay"
	_ "workflow/iot-gateway/devices/rfid"
)

func main() {
	gw := core.NewGateway()
	mux := http.NewServeMux()

	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		core.WriteJSON(w, http.StatusOK, map[string]any{"status": "ok", "service": "openwrt-iot-gateway"})
	})

	// Shared endpoints used by the ERP server.
	mux.HandleFunc("GET /devices", gw.DevicesHandler)
	mux.HandleFunc("POST /command", gw.CommandHandler)

	// Each device type mounts its own routes (see devices/<name>/).
	for _, d := range core.Registry {
		d.RegisterRoutes(mux, gw)
	}

	port := core.EnvOr("PORT", "8090")
	log.Printf("OpenWrt IoT Gateway listening on :%s (%d device types)", port, len(core.Registry))
	log.Fatal(http.ListenAndServe(":"+port, mux))
}
