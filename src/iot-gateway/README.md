# OpenWrt IoT Gateway (Go)

Lightweight 0-dependency Go gateway that sits on OpenWrt and translates between raw IoT device payloads and the ERP Server's standard JSON contract.

## Environment Variables

- `PORT` (default `8090`)
- `SERVER_URL` (e.g. `https://your-erp.vercel.app`)
- `IOT_GATEWAY_TOKEN` (must match `IOT_GATEWAY_TOKEN` on the ERP server)

## Cross-Compile for OpenWrt

```powershell
# ARM64 (Raspberry Pi / STB / NanoPi)
$env:GOOS="linux"; $env:GOARCH="arm64"; $env:CGO_ENABLED="0"; go build -ldflags="-s -w" -o iot-gateway-arm64 .

# MIPSLE (Common OpenWrt Routers)
$env:GOOS="linux"; $env:GOARCH="mipsle"; $env:GOMIPS="softfloat"; $env:CGO_ENABLED="0"; go build -ldflags="-s -w" -o iot-gateway-mipsle .

# x86_64
$env:GOOS="linux"; $env:GOARCH="amd64"; $env:CGO_ENABLED="0"; go build -ldflags="-s -w" -o iot-gateway-amd64 .
```

## Endpoints

- `GET /health`
- `POST /ingest/{adapter}/{device_id}` — Uplink from local LAN IoT device (`rfid`, `color_sensor`, `relay`) -> ERP Server
- `POST /command` — Downlink from ERP Server -> local LAN IoT device
