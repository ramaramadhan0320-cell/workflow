# Commands Reference

Semua perintah aplikasi utama dijalankan dari folder `src/main`, sedangkan gateway IoT dari `src/iot-gateway`.

## Setup Awal (`src/main`)

```powershell
cd src/main
Copy-Item .env.example .env
npm install
npx prisma generate
```

## Development (`src/main`)

```powershell
cd src/main
npm run dev
```

## Database & Seed (`src/main`)

```powershell
cd src/main
# Push skema Prisma ke Supabase PostgreSQL
npx prisma db push

# Generate Prisma Client
npx prisma generate

# Seed akun default admin (admin / admin123; set ADMIN_PASSWORD untuk mengganti)
npm run seed

# Buka Prisma Studio
npx prisma studio
```

## Testing & Build (`src/main`)

```powershell
cd src/main
npm test
npx tsc --noEmit
npm run build
npm start
```

## OpenWrt IoT Gateway (`src/iot-gateway`)

```powershell
cd src/iot-gateway
# Jalankan unit test adapter
go test -v ./...

# Cross-compile untuk OpenWrt ARM64 (Raspberry Pi / STB)
$env:GOOS="linux"; $env:GOARCH="arm64"; $env:CGO_ENABLED="0"; go build -ldflags="-s -w" -o iot-gateway-arm64 .

# Cross-compile untuk OpenWrt MIPSLE (Router umum)
$env:GOOS="linux"; $env:GOARCH="mipsle"; $env:GOMIPS="softfloat"; $env:CGO_ENABLED="0"; go build -ldflags="-s -w" -o iot-gateway-mipsle .
```
