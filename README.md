# Workflow

Aplikasi manajemen operasional, HR, absensi IoT, task, dan keuangan internal (Web + Android API), hasil rewrite dari CodeIgniter 4 ke **Next.js 16 + Tailwind CSS + shadcn/ui + Prisma (MySQL)**.

## Struktur Repo

- `src/main/` — Aplikasi Next.js fullstack utama.
- `src/legacy/` — Kode CodeIgniter 4 lama (arsip referensi).
- `docs/` — Dokumentasi proyek.

## Dokumentasi

- **Arsitektur & Daftar Modul**: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- **Daftar Perintah (Setup, Dev, DB, Test, Build)**: [docs/COMMANDS.md](./docs/COMMANDS.md)
- **Panduan Kontribusi**: [docs/CONTRIBUTIONS.md](./docs/CONTRIBUTIONS.md)

## Konfigurasi Environment

Salin template `src/main/.env.example` menjadi `src/main/.env` lalu sesuaikan `DATABASE_URL` dan `JWT_SECRET`. Langkah lengkap setup dan menjalankan aplikasi tersedia di [docs/COMMANDS.md](./docs/COMMANDS.md).
