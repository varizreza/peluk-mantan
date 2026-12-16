# PELUK MANTAN

**Pendampingan Layanan Urusan Kependudukan untuk Masyarakat Rentan**  
Slogan: *Hadir Mendampingi, Memudahkan Administrasi Kependudukan.*

## Aplikasi
- Website: https://varizreza.github.io/peluk-mantan/
- Repository: https://github.com/varizreza/peluk-mantan
- Backend demo Apps Script: dikonfigurasi pada PWA; URL default berasal dari deployment yang disampaikan pengelola.

## Versi 1.0
- PWA di GitHub Pages, backend Apps Script + Google Sheets.
- Login, hak akses per peran/wilayah, sandi awal wajib diganti.
- NIK terenkripsi, tampil tersamar, dibuka dengan PIN; catatan akses.
- Alur kasus, dashboard, rekap cetak, offline.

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
Ikuti docs/APPS_SCRIPT_SETUP.md.

## Keamanan
Data warga bersifat rahasia. Sebelum memakai data asli, penuhi syarat pada bagian E panduan setup. Belum ada verifikasi dua langkah, cadangan otomatis, maupun uji keamanan independen. Jangan menyimpan data atau sandi di GitHub.

## Produksi
Google Apps Script + Sheets bukan database produksi untuk adminduk pada rancangan ini. Migrasi memerlukan server/database resmi Pemprov, autentikasi dan otorisasi server-side, audit, enkripsi, backup/DR, SOP, penilaian dampak pelindungan data, serta persetujuan integrasi. Lihat docs/PRODUCTION_MIGRATION.md.

## Deployment
GitHub Actions pada .github/workflows/pages.yml menjalankan deployment ke GitHub Pages setiap ada push ke main. Periksa tab Actions untuk statusnya.

## Regulasi
Katalog adalah rujukan awal. Verifikasi status berlaku, perubahan, pencabutan, serta peraturan daerah melalui JDIH resmi dan bagian hukum sebelum dijadikan SOP.
