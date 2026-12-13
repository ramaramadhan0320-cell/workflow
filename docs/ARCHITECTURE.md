# Architecture

## Struktur Direktori

```text
workflow/
├── docs/               # Dokumentasi proyek
├── src/
│   ├── legacy/         # Aplikasi lama (CodeIgniter 4 / PHP) sebagai referensi
│   └── main/           # Aplikasi utama (Next.js 16 Fullstack)
└── README.md
```

## Tech Stack (`src/main`)

- **Framework**: Next.js 16 (App Router, Turbopack)
- **UI**: Tailwind CSS v4 + `shadcn/ui` + `lucide-react`
- **Database**: MySQL diakses melalui Prisma 6 (`prisma/schema.prisma`)
- **Auth & Security**: `jose` (HS256 JWT) + `bcryptjs` (kompatibel dengan hash PHP `$2y$`)
- **Testing**: Vitest (`tests/*.test.ts`)

## Autentikasi & Routing

- **Web**: Login via `POST /login/process` menyimpan JWT ke HTTP-only cookie `workflow_session`.
- **Android API**: Login via `POST /api-android/auth/login` mengembalikan `token` (access) dan `refresh_token`.
- **Versioning**: `next.config.ts` me-rewrite `/api-android/v1/:path*` ke `/api-android/:path*` sehingga kedua versi memakai handler yang sama tanpa duplikasi.
- **Shared Auth Guard**: `lib/request-auth.ts` menerima baik `Authorization: Bearer <token>` maupun cookie `workflow_session`.

## Daftar Modul

1. **Auth & Health**: `/login`, `/logout`, `/health`, `/api-android/auth/*`
2. **Dashboard, Profile & Roles**: `/dashboard`, `/profile`, `/roles`, `/api-android/dashboard/summary`, `/api-android/roles/list`
3. **Absensi & IoT Scanner**: `/absensi`, `/integration`, `/api/absensi/submit`, `/api/iot/*` (CORS enabled)
4. **Task & Task Payment**: `/detail`, `/task/*`, `/payment/store`, `/api/tasks`, `/api-android/task/*`
5. **Payment & Slip Gaji**: `/payment`, `/payment-management`, `/api-android/payment/*`
6. **Report, Announcement & Bank File**: `/report`, `/announcement`, `/bank-file`, `/api-android/report/*`, `/api-android/announcement/*`, `/api-android/bank-file/*`

Untuk menjalankan aplikasi, database, atau test, lihat [COMMANDS.md](./COMMANDS.md).
