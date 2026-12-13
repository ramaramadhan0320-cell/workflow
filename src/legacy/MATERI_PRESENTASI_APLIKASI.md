# MATERI PRESENTASI APLIKASI WORKFLOW
**CI4 Backend Web + Flutter Mobile App**  
**Tanggal:** 25 Juli 2026 | **Versi:** 1.0 (Hermes Audit)  
**Target Audience:** Stakeholder / Technical Lead / DevOps

---

## 1. RINGKASAN EKSEKUTIF

| Metrik | Nilai |
|--------|-------|
| **Total Audit Items** | 29 |
| **Sudah Fixed (Kode)** | 21 (72%) |
| **Parsial / Belum Lengkap** | 2 (Audit Trail, API v1) |
| **Hardening Lanjutan** | 4 (Flutter) + 1 (Route cleanup) |
| **Infrastruktur Production** | 5 item (butuh VPS/SSL/CI/CD) |
| **Skor Keamanan Kode** | 65/100 — **Siap Staging** |

**Kesimpulan:** Aplikasi **siap staging**. Blocker production utama: **Audit Trail (9 controller)** & **API v1 Routes (hanya 40% lengkap)**. Infra butuh Docker + Cloudflare Tunnel setup.

---

## 2. PERBAIKAN YANG SUDAH SELESAI (21 ITEM)

### Backend CI4 (15 Item)
| Area | Perbaikan Kunci |
|------|-----------------|
| **Auth & JWT** | Hapus dual auth (`apiauth` legacy), JWT config jadi class `BaseConfig` + validasi secret min 32 char, rate limit login (5x/menit) & refresh (10x/menit) |
| **Validasi** | Unique username/email di Model, MIME + size limit upload (foto 2MB, bank file 50MB), password reset min 8 char |
| **Security** | `$allowedHostnames` diisi, CORS whitelist di `.env`, CSP `imageSrc` allow http/https, cURL timeout 3/5 detik |
| **Nextcloud** | Semua controller pakai `env('nextcloud.url')` — **0 hardcode IP** |
| **API Versioning** | Health check endpoint, response format standar `status/message/data` |
| **Data Protection** | Soft Deletes aktif di UserModel (`deleted_at`) |

### Flutter Mobile (6 Item)
| Area | Perbaikan Kunci |
|------|-----------------|
| **Arsitektur** | `ApiService` → adapter `@Deprecated` delegate 100% ke `ApiClient` (single source of truth) |
| **Config** | Dynamic baseUrl via `--dart-define=API_BASE_URL` (default localhost) |
| **Resilience** | Mutex lock auto-refresh token, auto-retry 2x (500ms) untuk network/5xx, `requestWithRetry()` helper |
| **Error Handling** | `ApiException` terstruktur dengan `userMessage` & `isRetryable` flag |

### Relasi API (4 Item)
- Header `X-User-Id` legacy diabaikan (backend pakai JWT `sub` claim)
- Base URL sync: Flutter `--dart-define` ↔ CI4 `app.baseURL`
- CORS preflight handled global
- JWT format kompatibel (Bearer + `sk` claim binding)

---

## 3. PERBAIKAN YANG BELUM SELESAI (6 ITEM KODE)

| # | Item | Status | Blocker? |
|---|------|--------|----------|
| **BE-02** | **Audit Trail** — Class ada, tapi hanya `Auth.php` pakai. **9 controller sensitif belum** (BankFile, Payment, Task, PaymentManagement, Report, Roles, Announcement, Integration, Absensi) | 🔴 Parsial | **Ya** — compliance & traceability |
| **BE-03** | **API v1 Routes** — Hanya 31/78+ route (40%). Route lama `/api-android/` masih lengkap & dipakai | 🔴 Parsial | **Ya** — breaking changes management |
| **BE-01** | Route non-v1 cleanup (hapus/redirect setelah v1 lengkap & client migrasi) | 🟢 Low | Tidak |
| **FL-01** | Certificate Pinning / TLS Validation (butuh cert production dulu) | 🟠 High | **Ya** — MITM protection |
| **FL-02** | Biometric re-verification untuk aksi sensitif (gaji, reset password, upload) | 🟠 High | **Ya** — device security |
| **FL-03** | Offline cache / optimistic UI (Hive/SQLite queue) | 🟡 Medium | Tidak |

---

## 4. INFRASTRUKTUR PRODUCTION YANG HARUS DILAKUKAN (5 ITEM)

| # | Item | Deskripsi | Dependensi |
|---|------|-----------|------------|
| **INFRA-01** | **Dockerize CI4 + MySQL + Nextcloud** | Multi-container: `php-fpm`, `nginx`, `mysql`, `nextcloud`, `redis` (queue/cache). `Dockerfile` + `docker-compose.yml` | Base image PHP 8.2+, volume persist |
| **INFRA-02** | **Cloudflare Tunnel (cloudflared)** | Gantikan public IP. Tunnel `https://api.domain.com` → container `nginx:80/443`. Zero trust access policy | Cloudflare account, domain terverifikasi |
| **INFRA-03** | **SSL/TLS Termination** | Let's Encrypt via Cloudflare (Full Strict) atau cert-manager di Docker. Nextcloud `ssl_verify = true` | Valid cert, DNS proxied |
| **INFRA-04** | **CI/CD Pipeline** | GitHub Actions: test → build image → push registry → deploy SSH ke VPS (docker-compose pull/up) | Registry (GHCR/Docker Hub), SSH key VPS |
| **INFRA-05** | **Backup & Monitoring** | Cron backup MySQL harian ke S3/MinIO. Health check `/health` di Cloudflare Load Balancer. Log aggregation (Loki/Papertrail) | Storage backup, monitoring stack |

> **Arsitektur Deployment Target:**
```
Internet → Cloudflare (WAF, DDoS, SSL) 
  → Cloudflare Tunnel (cloudflared daemon di VPS) 
    → Docker Network (nginx:80/443) 
      → php-fpm (CI4) + mysql + nextcloud + redis
```

---

## 5. KONDISI RELASI API TERBARU (WEB ↔ ANDROID)

| Aspek | Kondisi Saat Ini | Catatan |
|-------|------------------|---------|
| **Auth Flow** | JWT Bearer + `sk` claim (secret_key binding) | Login → access token (1h) + refresh token (30d) |
| **Token Refresh** | Auto di Flutter (`ApiClient` mutex lock) + rate limit backend (10x/menit) | Race condition resolved |
| **Endpoint** | **Dual mode**: `/api-android/*` (lama, lengkap) + `/api-android/v1/*` (baru, 40%) | Client Flutter masih pakai route lama |
| **CORS** | Whitelist di `.env` (`CORS_ALLOWED_ORIGINS`) | Dynamic via `Cors` filter |
| **Header** | Flutter kirim `Authorization: Bearer` + `X-User-Id` (legacy) | Backend ignore `X-User-Id`, pakai JWT `sub` |
| **Error Format** | Standar `{'status':int,'message':string,'data':mixed}` | Flutter `ApiException` mapping otomatis |
| **Health Check** | `/health` & `/api-android/health` → `{'status':'UP',...}` | Siap untuk Cloudflare Load Balancer probe |

**Action Required:** Lengkapi v1 routes → migrasi Flutter `API_BASE_URL` ke `/v1/` → hapus route lama.

---

## 6. STRATEGI HOSTING: DOCKER + CLOUDFLARE TUNNEL

### Kenapa Docker?
- **Consistency:** Dev/Staging/Prod identik (image sama)
- **Isolation:** CI4, MySQL, Nextcloud, Redis terpisah, skalabel independen
- **Rollback:** `docker-compose down && docker-compose up -d` image tag sebelumnya
- **CI/CD Native:** Build → push registry → deploy via SSH `docker-compose pull && up -d`

### Kenapa Cloudflare Tunnel (bukan Public IP)?
| Alasan | Detail |
|--------|--------|
| **Zero Public IP** | VPS tidak expose port 80/443 ke internet — hanya outbound ke Cloudflare edge |
| **WAF + DDoS** | Cloudflare gratis: rate limit, bot fight, managed ruleset |
| **SSL Managed** | Universal SSL (Full Strict) otomatis, cert rotation gratis |
| **Access Policy** | Zero Trust: email/SSO/device posture sebelum sampai aplikasi |
| **Load Balancing** | Multi-origin, health check, geo-routing gratis |
| **Cost** | Gratis untuk tunnel + DNS + WAF basic |

### Implementasi Singkat
```yaml
# docker-compose.yml (ringkas)
services:
  nginx:
    image: nginx:alpine
    ports: ["80:80", "443:443"]
    volumes: [./nginx.conf:/etc/nginx/nginx.conf]
  php-fpm:
    build: ./ci4
    volumes: [./ci4:/var/www/html]
  mysql:
    image: mysql:8.0
    environment: [MYSQL_ROOT_PASSWORD, MYSQL_DATABASE]
  nextcloud:
    image: nextcloud:fpm
  redis:
    image: redis:alpine

# cloudflared (systemd service di VPS)
cloudflared tunnel run --config /etc/cloudflared/config.yml workflow-tunnel
```

---

## 7. ROADMAP KE PRODUCTION

| Sprint | Fokus | Deliverable |
|--------|-------|-------------|
| **1 (1-2 minggu)** | **Code Hardening Kritikal** | BE-02: Audit trail 9 controller ✅<br>BE-03: v1 routes 100% lengkap ✅<br>Flutter migrasi ke `/v1/` ✅ |
| **2 (2-3 minggu)** | **Dockerize & Staging** | `Dockerfile` + `docker-compose.yml` ✅<br>Deploy staging VPS via Docker ✅<br>Cloudflare Tunnel setup ✅ |
| **3 (1-2 minggu)** | **SSL & Hardening Flutter** | Cert production + Cert Pinning (FL-01) ✅<br>Biometric (FL-02) ✅<br>Offline cache (FL-03) ✅ |
| **4 (1 minggu)** | **CI/CD & Ops** | GitHub Actions pipeline ✅<br>Backup cron + monitoring ✅<br>Load test & pen test ✅ |
| **5** | **Go Live** | DNS cutover → Cloudflare Tunnel production ✅ |

---

## 8. KESIMPULAN UNTUK STAKEHOLDER

> **Aplikasi WORKFLOW (CI4 + Flutter) arsitektur sudah solid, keamanan core sudah aman (JWT, rate limit, validasi, soft delete).**
>
> **2 Blocker Kode:** Audit Trail (9 controller) & API v1 Routes (hanya 40%) — **estimasi 1-2 minggu**.
>
> **Infra Strategy:** **Docker + Cloudflare Tunnel** — no public IP, managed SSL, WAF gratis, zero-trust ready. Estimasi setup 2-3 minggu.
>
> **Total ke Production Ready: ~4-6 minggu** (tergantung resource DevOps).

---

*Dokumen ini ringkasan dari audit Hermes Agent (versi 1.1) — bukti detail di `LAPORAN_AUDIT_HERMES_PRODUKSI.md`.*