# Architecture (v2.2)

## Struktur Direktori

```text
workflow/
├── docs/
│   ├── ARCHITECTURE.md
│   ├── COMMANDS.md
│   ├── CONTRIBUTIONS.md
│   └── PRD_WORKFLOW_v2.2.pdf
├── src/
│   ├── legacy/         # Aplikasi lama (CodeIgniter 4 / PHP) — arsip referensi
│   ├── main/           # Aplikasi utama (Next.js 16 Fullstack ERP + REST API)
│   └── iot-gateway/    # OpenWrt IoT Gateway (Go stdlib, Adapter Pattern)
└── README.md
```

## Tech Stack

- **ERP Server (`src/main`)**: Next.js 16 (App Router, Turbopack), Tailwind CSS v4, `shadcn/ui`, `lucide-react`
- **Database**: Supabase PostgreSQL via Prisma 6 (`src/main/prisma/schema.prisma`)
- **Storage Engine v2**: S3-Compatible (`@aws-sdk/client-s3` — mendukung Supabase Storage, AWS S3, Cloudflare R2, MinIO, dengan fallback disk lokal)
- **Auth & RBAC**: `jose` (HS256 JWT) + `bcryptjs` (`$2y$` compatible), 3 peran (`owner`, `admin`, `karyawan`), rate limiting 5 req/menit
- **Documents & Export**: `pdf-lib` (Slip Gaji PDF resmi), `xlsx` (Export Laporan Harian `.xlsx`)
- **OpenWrt IoT Gateway (`src/iot-gateway`)**: Go 1.22+ (100% stdlib, 0 external dependencies)
- **Testing**: Vitest (`src/main/tests/`) & `go test` (`src/iot-gateway/main_test.go`)

## Arsitektur IoT Modular (OpenWrt Gateway)

Semua komunikasi ke/dari perangkat IoT wajib melalui **OpenWrt IoT Gateway (`src/iot-gateway`)**. Server ERP tidak menyimpan tabel daftar device (`iot_devices` dihapus) dan tidak perlu mengenal format raw tiap perangkat:

1. **Dynamic Discovery (`GET /devices`)**: ERP (`/integration`) memanggil `GET /api/v2/iot/gateway/devices` -> OpenWrt membaca `devices.json` secara dinamis.
   - `mode: "push"` (RFID, Sensor Warna): tampil sebagai info saja (tidak ada tombol aksi dari server).
   - `mode: "control"` (Relay Listrik, dll.): otomatis merender tombol aksi sesuai `actions` yang dideklarasikan OpenWrt.
2. **Uplink (`Alat IoT -> OpenWrt -> ERP`)**: Alat kirim payload raw ke `POST /ingest/{adapter}/{device_id}` -> Adapter Go menstandarisasi ke `{ event, device_id, payload, timestamp }` -> diteruskan ke `POST /api/v2/iot/gateway/ingest` (`X-GATEWAY-TOKEN`).
3. **Downlink (`ERP -> OpenWrt -> Alat IoT`)**: Admin/Owner klik tombol aksi -> `POST /api/v2/iot/gateway/command` -> OpenWrt menerjemahkan perintah standar ke payload raw alat via Adapter -> kirim ke perangkat LAN.

## Modul Utama (`src/main`)

1. **Auth & Health**: `/login`, `/logout`, `/health`, `/api-android/auth/*` (rewrite `/api-android/v1/*`)
2. **Dashboard, Profile & SDM/Roles**: `/dashboard`, `/profile`, `/roles` (`owner`/`admin`/`karyawan`, `gaji_total`, `rfid_id`)
3. **Tasklist & Payment Lock**: `/detail`, `/task/*`, `/payment/store` (5 tahap: `pending` -> `payment pending` -> `proses` [wajib `paid`] -> `finishing` -> `done` + auto-sync ke `/report` label `sistem`)
4. **Stok Gudang (`/warehouse`)**: Master barang + kode warna unik, penyesuaian manual `+/-` (`/api/v2/warehouse/items/[id]/adjust`), sinkronisasi otomatis via event `warehouse_color`
5. **Absensi & IoT Gateway**: `/absensi` (WIB `Asia/Jakarta` unique per hari), `/integration` (Dynamic Discovery)
6. **Payroll & Payment Management**: `/payment` (`GajiPokok / 30`, potongan Sakit `0.5x` & Izin `1x`, PDF Slip Gaji), `/payment-management` (ACC `payroll/submitted/` -> `payroll/acc/`, Flush per user, Bypass pro-rata)
7. **Financial Report**: `/report` (reset harian, Modal Awal, statistik Manpower, export `.xlsx`)
8. **Announcement & Document Vault**: `/announcement`, `/bank-file` (Storage Engine v2 + metadata `bank_files`)
9. **Modular Iframe Apps**: `/modules` & `/m/[slug]` (tambah modul eksternal berbasis iframe dengan validasi anti-bentrok route)

Untuk menjalankan aplikasi, database, build, atau cross-compile OpenWrt, lihat [COMMANDS.md](./COMMANDS.md).
