# PELUK MANTAN

**Pendampingan Layanan Urusan Kependudukan untuk Masyarakat Rentan**  
Slogan: *Hadir Mendampingi, Memudahkan Administrasi Kependudukan.*

## Aplikasi
- Website: https://varizreza.github.io/peluk-mantan/
- Repository: https://github.com/varizreza/peluk-mantan
- Backend demo Apps Script: dikonfigurasi pada PWA; URL default berasal dari deployment yang disampaikan pengelola.

## Arsitektur v0.3 — Hybrid
- Frontend PWA: GitHub Pages.
- Backend prototipe: Google Apps Script Web App.
- Database prototipe: Google Sheets berisi data sintetis.
- Target produksi: migrasi ke server dan database resmi Pemprov Kepri setelah tata kelola, keamanan, dan persetujuan integrasi tersedia.

## Fitur v0.3
- Dashboard ringkasan kasus dan rujukan regulasi.
- Pelaporan warga dan manajemen kasus.
- Pengaturan Backend: URL Apps Script, tes koneksi, pilih sumber data lokal/Apps Script.
- Sinkronisasi kasus simulasi ke/dari Google Sheets.
- Ekspor data demonstrasi ke CSV.
- Katalog regulasi dan panduan pengguna.
- PWA manifest dan service worker.

## Struktur utama
- index.html — frontend PWA.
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
Ikuti docs/APPS_SCRIPT_SETUP.md. Buat project Apps Script, salin apps-script/Code.gs dan apps-script/appsscript.json, jalankan setupDemoDatabase(), deploy sebagai Web App, lalu masukkan URL /exec di menu Pengaturan Backend. URL default saat ini sudah diisi pada PWA dari endpoint yang diberikan pengelola; pengguna masih harus menekan Tes koneksi dan Gunakan Apps Script.

## Peringatan keamanan
**v0.3 adalah prototipe dengan data simulasi. Dilarang memasukkan data penduduk sebenarnya.** Deployment Apps Script yang dapat diakses publik dapat dibaca/ditulis pihak lain. Jangan gunakan NIK, nomor KK, nama lengkap, tanggal lahir lengkap, alamat rinci, nomor telepon, foto dokumen, biometrik, data kesehatan, atau informasi pribadi lain.

URL Web App bukan password. Validasi input demo bukan autentikasi. Jangan simpan kredensial/API secret atau data pribadi pada GitHub. Belum tersedia autentikasi/otorisasi produksi, pembatasan data berdasarkan wilayah, audit log server terverifikasi, enkripsi/retensi terkelola, backup/DR, SLA, atau integrasi SIAK.

## Produksi
Google Apps Script + Sheets bukan database produksi untuk adminduk pada rancangan ini. Migrasi memerlukan server/database resmi Pemprov, autentikasi dan otorisasi server-side, audit, enkripsi, backup/DR, SOP, penilaian dampak pelindungan data, serta persetujuan integrasi. Lihat docs/PRODUCTION_MIGRATION.md.

## Deployment
GitHub Actions pada .github/workflows/pages.yml menjalankan deployment ke GitHub Pages setiap ada push ke main. Periksa tab Actions untuk statusnya.

## Regulasi
Katalog adalah rujukan awal. Verifikasi status berlaku, perubahan, pencabutan, serta peraturan daerah melalui JDIH resmi dan bagian hukum sebelum dijadikan SOP.
