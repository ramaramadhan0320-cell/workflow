# Commands Reference

Semua perintah pengembangan dijalankan dari folder `src/main` kecuali disebutkan lain.

## Setup Awal

```powershell
cd src/main
Copy-Item .env.example .env
npm install
npx prisma generate
```

## Development

```powershell
cd src/main
npm run dev
```

## Database (Prisma)

```powershell
cd src/main
# Sinkronkan schema dari MySQL yang sudah ada
npx prisma db pull

# Generate Prisma Client setelah mengubah prisma/schema.prisma
npx prisma generate

# Buka Prisma Studio (GUI database)
npx prisma studio
```

## Testing & Verifikasi

```powershell
cd src/main
# Jalankan seluruh unit test (Vitest)
npm test

# Cek tipe TypeScript
npx tsc --noEmit

# Build produksi Next.js
npm run build

# Jalankan hasil build produksi
npm start
```

## Lint

```powershell
cd src/main
npm run lint
```
