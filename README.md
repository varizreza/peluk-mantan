# PELUK MANTAN

**Pendampingan Layanan Urusan Kependudukan untuk Masyarakat Rentan**  
Slogan: *Hadir Mendampingi, Memudahkan Administrasi Kependudukan.*

## Aplikasi
- Website: https://varizreza.github.io/peluk-mantan/
- Repository: https://github.com/varizreza/peluk-mantan
- Backend demo Apps Script: dikonfigurasi pada PWA; URL default berasal dari deployment yang disampaikan pengelola.

## Arsitektur v0.4
- Frontend PWA: GitHub Pages. Backend prototipe: Apps Script + Google Sheets (data sintetis).
- Target produksi: server dan database resmi Pemprov Kepri.

## Fitur v0.4
- Login dan hak akses per peran serta wilayah, diperiksa di backend; kelola akun.
- Alur kasus: pendamping, prioritas, tenggat, jadwal jemput bola, riwayat tindak lanjut.
- Dashboard grafik status, wilayah, kategori; jadwal kunjungan.
- Laporan & Rekap per periode/wilayah, cetak atau simpan PDF; ekspor CSV.
- Ramah HP, dapat dipasang, bekerja offline dengan antrean sinkronisasi.

## Struktur utama
- index.html — halaman PWA.
- assets/app.js, app.css, regulasi.js — logika, tampilan, katalog.
- manifest.webmanifest — konfigurasi PWA.
- sw.js — cache aplikasi.
- assets/icon.svg — ikon.
- apps-script/Code.gs — backend Apps Script demo.
- apps-script/appsscript.json — manifest Apps Script.
- docs/BLUEPRINT.md — blueprint inovasi.
- docs/MANUAL_BOOK.md — manual book.
- docs/APPS_SCRIPT_SETUP.md — panduan setup backend.
- docs/PRODUCTION_MIGRATION.md — jalur migrasi ke infrastruktur resmi.
- .github/workflows/pages.yml — deployment GitHub Pages.

## Menjalankan lokal
Jalankan dari folder repository:
    python -m http.server 8000
Lalu buka http://localhost:8000.

## Menyiapkan backend
Ikuti docs/APPS_SCRIPT_SETUP.md. Pengguna v0.3 wajib menyalin Code.gs baru dan deploy ulang.

## Peringatan keamanan
**Prototipe dengan data simulasi. Dilarang memasukkan data penduduk sebenarnya** (NIK, KK, nama lengkap, alamat rinci, telepon, dokumen, biometrik, data kesehatan). Login v0.4 belum setara produksi: tanpa MFA, audit tahan manipulasi, enkripsi/retensi terkelola, backup/DR, SLA, atau integrasi SIAK. Jangan simpan sandi atau data pribadi di GitHub.

## Produksi
Google Apps Script + Sheets bukan database produksi untuk adminduk pada rancangan ini. Migrasi memerlukan server/database resmi Pemprov, autentikasi dan otorisasi server-side, audit, enkripsi, backup/DR, SOP, penilaian dampak pelindungan data, serta persetujuan integrasi. Lihat docs/PRODUCTION_MIGRATION.md.

## Deployment
GitHub Actions pada .github/workflows/pages.yml menjalankan deployment ke GitHub Pages setiap ada push ke main. Periksa tab Actions untuk statusnya.

## Regulasi
Katalog adalah rujukan awal. Verifikasi status berlaku, perubahan, pencabutan, serta peraturan daerah melalui JDIH resmi dan bagian hukum sebelum dijadikan SOP.
