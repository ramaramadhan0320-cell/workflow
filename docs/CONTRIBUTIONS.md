# Contributing Guidelines

## Prinsip Pengembangan

- **Smallest Complete Change**: Tulis kode seminimal mungkin yang menyelesaikan masalah secara utuh. Hindari abstraksi atau fitur yang tidak diminta.
- **Jangan Ubah `src/legacy`**: Folder `src/legacy` hanya untuk referensi migrasi. Semua pengembangan dilakukan di `src/main`.
- **Kompatibilitas Endpoint**: Pertahankan path endpoint Web, IoT, dan Android API (`/api-android/*` dan `/api-android/v1/*`) agar klien yang sudah ada tetap berjalan.

## Alur Kerja & Commit

1. Kerjakan perubahan secara terfokus per modul/fitur (**1 modul = 1 commit**).
2. Sertakan minimal 1 unit test di `src/main/tests/` untuk setiap modul atau logika non-trivial baru.
3. Pastikan seluruh test, typecheck, dan build lolos sebelum commit (lihat [COMMANDS.md](./COMMANDS.md)).
4. Gunakan format commit konvensional (`feat(...)`, `fix(...)`, `chore(...)`, `docs(...)`) dengan GPG signing aktif.
5. Jangan pernah commit file `.env` — perbarui `src/main/.env.example` jika menambah environment variable baru.
