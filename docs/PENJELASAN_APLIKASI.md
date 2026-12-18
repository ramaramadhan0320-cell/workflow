# Mengenal Aplikasi Workflow ERP (Panduan untuk Non-Teknis)

Dokumen ini menjelaskan aplikasi **Workflow** dengan bahasa sehari-hari yang mudah dipahami, tanpa istilah teknis yang rumit.

---

## 1. Ini Tentang Apa?

Ini adalah proyek digitalisasi operasional perusahaan agar pekerjaan sehari-hari — mulai dari mencatat pesanan pelanggan, memantau stok bahan baku di gudang, absensi karyawan, menghitung gaji bulanan, sampai laporan keuangan harian — **tidak lagi dilakukan manual di kertas atau Excel yang terpisah-pisah**, melainkan terhubung otomatis dalam satu sistem.

---

## 2. Ini Software / Aplikasi Apa?

Ini adalah **aplikasi ERP (Enterprise Resource Planning)** internal bernama **Workflow**.

Bayangkan **ERP** seperti **"buku besar digital serba bisa"** untuk perusahaan: semua divisi (operasional, gudang, HR/SDM, dan keuangan) bekerja di satu tempat yang sama sehingga datanya selalu sinkron dan transparan.

---

## 3. Jelasin Dong Aplikasinya!

Secara sederhana, di dalam aplikasi Workflow ada beberapa menu utama:

- **Dashboard**: Halaman ringkasan untuk melihat kondisi perusahaan hari ini secara cepat (jumlah tugas, karyawan aktif, stok gudang, dan pengumuman terbaru).
- **Task Management (Daftar Pesanan/Tugas)**: Mencatat pesanan dari pelanggan dari awal sampai selesai (*Pending -> Menunggu Bayar -> Proses -> Finishing -> Selesai*). Hebatnya, pesanan **terkunci otomatis** — tidak bisa masuk tahap produksi (*Proses*) sebelum pembayaran dikonfirmasi lunas.
- **Stok Gudang**: Memantau jumlah bahan baku secara langsung (*real-time*). Stok bisa ditambah/dikurangi manual atau otomatis lewat sensor.
- **Absensi**: Mencatat kehadiran karyawan setiap hari (Hadir, Sakit, Izin) — bisa lewat kartu/QR otomatis atau tombol manual.
- **Payroll & Slip Gaji**: Menghitung gaji bersih karyawan tiap bulan secara otomatis (Gaji Pokok + Bonus - Kasbon - Potongan Sakit/Izin), lalu mencetak **Slip Gaji PDF resmi** dan mengirimkannya ke antrean persetujuan (*ACC*) Admin/Owner.
- **Laporan Keuangan Harian**: Mencatat modal awal, uang masuk (otomatis dari pembayaran pesanan + manual), uang keluar, dan saldo akhir per hari. Bisa diunduh langsung menjadi file **Excel (`.xlsx`)**.
- **Pengumuman & Dokumen (Bank File)**: Papan pengumuman internal dan tempat penyimpanan file penting perusahaan bersama.
- **Modular Apps**: Admin bisa menambahkan menu aplikasi web lain ke dalam sidebar hanya dengan memasukkan nama dan alamat URL-nya.
- **IoT Hub**: Pusat kendali perangkat pintar (alat fisik di kantor/workshop).

---

## 4. Pakai Apa Saja dan Cara Membuatnya Gimana?

Aplikasi ini dibangun ulang dari sistem lama (PHP) menjadi sistem modern menggunakan bahan-bahan utama berikut:

- **Kerangka Aplikasi (Next.js)**: Pondasi utama untuk membangun tampilan web sekaligus mesin pengolah datanya.
- **Desain Tampilan (Tailwind CSS & shadcn/ui)**: Komponen tampilan modern agar bersih, rapi, dan nyaman dibuka di laptop maupun HP.
- **Penyimpanan Data (Supabase PostgreSQL)**: "Lemari arsip digital" di cloud tempat menyimpan semua data pesanan, absensi, stok, dan keuangan dengan aman.
- **Penyimpanan File (Storage S3-Compatible)**: "Gudang file" untuk menyimpan Slip Gaji PDF dan dokumen perusahaan.
- **Jembatan Alat Pintar (Go di OpenWrt)**: Program super ringan yang dipasang di router kantor (OpenWrt) untuk menghubungkan alat fisik ke aplikasi.

**Cara membuatnya secara garis besar:**
1. Merancang alur bisnis dan aturan perusahaan (dituangkan dalam dokumen PRD).
2. Membangun kerangka database untuk menyimpan semua catatan.
3. Membangun fitur satu per satu (Login, Tugas, Gudang, Absensi, Gaji, Keuangan, hingga IoT) sambil dites secara otomatis.
4. Mengunggah aplikasi ke server cloud (**Vercel**) agar bisa diakses dari mana saja lewat browser atau aplikasi Android.

---

## 5. Fungsinya Buat Apa?

- **Mengurangi kesalahan hitung**: Gaji, potongan absensi, dan saldo kas harian dihitung otomatis oleh sistem dengan rumus yang sama.
- **Mencegah kebocoran operasional**: Pesanan yang belum dibayar tidak bisa langsung diproduksi; pembayaran lunas otomatis masuk ke laporan keuangan.
- **Hemat waktu**: Tidak perlu rekap absensi, slip gaji PDF, dan laporan Excel satu per satu secara manual.
- **Transparan & rapi**: Pemilik (*Owner*), Admin, dan Karyawan punya hak akses masing-masing sesuai perannya.

---

## 6. Pakai IoT?

**Ya, pakai!** Aplikasi ini terhubung langsung dengan perangkat IoT yang ada di kantor/workshop.

---

## 7. IoT Itu Apa?

**IoT (Internet of Things)** secara sederhana adalah **benda/alat fisik sehari-hari yang diberi "otak kecil" dan koneksi internet** supaya bisa mengirim data atau dikendalikan dari jarak jauh lewat aplikasi.

Contoh gampangnya: mesin absen kartu, sensor pendeteksi barang di gudang, atau saklar listrik pintar yang bisa dimatikan dari HP/laptop.

---

## 8. IoT Buat Apa di Aplikasi Ini?

Di Workflow, IoT dipakai untuk 3 kebutuhan nyata di lapangan:

1. **Absensi Otomatis (RFID / QR Scanner)**: Karyawan cukup tempel kartu atau scan QR di alat — kehadiran dan jam masuk langsung tercatat otomatis di aplikasi.
2. **Hitung Stok Gudang Otomatis (Sensor Warna)**: Saat bahan baku melewati sensor warna (misal warna hijau = Bahan A1, ungu = Bahan B4), jumlah stok di aplikasi otomatis bertambah `+1`.
3. **Kontrol Utilitas (misal Saklar Listrik Workshop)**: Admin/Owner bisa menyalakan atau mematikan perangkat listrik dari tombol di halaman **IoT Hub** aplikasi.

Semua alat ini bersifat **modular**: kalau suatu saat perusahaan menambah alat IoT baru, cukup didaftarkan di router kantor (OpenWrt) dan alat tersebut otomatis muncul di aplikasi tanpa perlu bongkar kode aplikasi utama.

---

## 9. Penjelasan Teknis (Frontend, Backend, dll.) dengan Analogi Restoran

Agar mudah dibayangkan, anggap aplikasi ini seperti sebuah **Restoran**:

- **Frontend (Tampilan Depan)** = **Ruang Makan & Buku Menu**
  Bagian yang dilihat dan diklik langsung oleh pengguna di browser (tombol, tabel, form, grafik). Dibuat dengan **Next.js, Tailwind CSS, dan shadcn/ui**.
- **Backend (Mesin Belakang)** = **Dapur**
  Bagian yang bekerja di balik layar: mengecek username & password, menghitung gaji bersih, memvalidasi apakah pesanan sudah lunas, membuat PDF slip gaji, dan membuat file Excel.
- **Database** = **Gudang Catatan & Bahan**
  Tempat semua data disimpan secara terstruktur dan aman menggunakan **PostgreSQL (Supabase)**.
- **API (Application Programming Interface)** = **Pelayan**
  Perantara yang mengantarkan permintaan dari ruang makan (Web & Aplikasi Android) ke dapur (Backend), lalu membawa hasilnya kembali.
- **IoT Gateway (OpenWrt + Go)** = **Penerjemah Khusus Alat Lapangan**
  Setiap alat IoT punya "bahasa" sendiri-sendiri. Router OpenWrt di kantor bertugas menerjemahkan bahasa alat-alat tersebut ke satu bahasa standar sebelum dikirim ke server utama, sekaligus melindungi alat kantor agar tidak terbuka langsung ke internet.
