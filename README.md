# Workflow ERP Mobile

Aplikasi mobile React Native (Expo + TypeScript + Expo Router) yang meniru
aplikasi web Workflow ERP: login, dashboard, dan seluruh 13 halaman modulnya.

## Menjalankan

```bash
npm install
npx expo start        # scan QR dengan Expo Go, atau tekan w untuk versi web
```

Akun demo: `admin` / `admin123` (dicek lokal; password bisa diganti di My Profile
selama sesi berjalan).

## Struktur

- `src/app/` rute Expo Router: `login`, `(app)/dashboard`, `(app)/module/[slug]`
- `src/modules/` satu folder per modul (Task, Gudang, Attendance, IoT, Payroll,
  Payment Mgmt, Financial Report, Announcements, Document Vault, Users & Roles,
  Modular Apps, My Profile), didaftarkan di `registry.tsx`
- `src/components/` komponen bersama (Card, Button, Field, Badge, dialog, dll)
- `src/data/mock.ts` data contoh yang mencerminkan isi akun admin di web
- `src/theme.ts` palet slate + aksen biru, font Geist, radius dari desain asli

## Status data

Semua data masih mock dan state tiap layar berdiri sendiri sampai API backend
tersambung. Beberapa nilai diturunkan secara lokal karena tidak terlihat dari
aplikasi web: email pengguna baru (`username@workflow.local`), rute modul
(`/<slug-nama>`), dan payload QR (`WORKFLOW-USER-<id>`).
