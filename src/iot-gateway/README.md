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
- `GET /devices` — Discovery for the ERP Server (`X-GATEWAY-TOKEN`)
- `POST /ingest/{adapter}/{device_id}` — Uplink from local LAN IoT device (`rfid`, `color_sensor`, `relay`) -> ERP Server (`X-GATEWAY-TOKEN`)
- `POST /command` — Downlink from ERP Server -> local LAN IoT device (`X-GATEWAY-TOKEN`)

Every endpoint except `/health` requires the `X-GATEWAY-TOKEN` header. Auth fails closed: if `IOT_GATEWAY_TOKEN` is unset, all protected endpoints reject requests. Local IoT devices must send the same token when posting to `/ingest/...`.

## Struktur & Menambah Alat Baru

```text
src/iot-gateway/
+-- main.go              # setup server + import tiap alat
+-- devices.json         # daftar perangkat (dibaca dinamis)
+-- core/                # tipe standar, interface Device, logika bersama
+-- devices/
    +-- rfid/            # 1 folder = 1 tipe alat (translator + API handler + test)
    +-- colorsensor/
    +-- relay/
```

Tambah alat baru:
1. Buat folder `devices/<nama>/<nama>.go` (package `<nama>`), implement interface `core.Device`, dan panggil `core.Register(Device{})` di `init()`.
2. Tambah 1 baris import `_ "workflow/iot-gateway/devices/<nama>"` di `main.go`.
3. Daftarkan perangkatnya di `devices.json`.
