# PELUK MANTAN

**Pendampingan Layanan Urusan Kependudukan untuk Masyarakat Rentan**  
Slogan: *Hadir Mendampingi, Memudahkan Administrasi Kependudukan.*

## Aplikasi
- Website: https://varizreza.github.io/peluk-mantan/
- Repository: https://github.com/varizreza/peluk-mantan

## Arsitektur v0.3 — Hybrid
- Frontend PWA: GitHub Pages.
- Backend prototipe: Google Apps Script Web App.
- Database prototipe: Google Sheets dengan data simulasi saja.
- Target produksi: migrasi ke server dan database resmi Pemprov Kepri setelah tata kelola, keamanan, dan persetujuan integrasi tersedia.

## Fitur
- Dashboard kasus dan rujukan regulasi.
- Pelaporan warga dan manajemen kasus.
- Pengaturan backend untuk URL Apps Script.
- Tes koneksi, pilih penyimpanan lokal/Apps Script, tarik data, dan kirim data simulasi.
- Katalog regulasi.
- PWA manifest dan service worker.
- Blueprint dan manual book.

## Struktur
- index.html — frontend aplikasi.
- manifest.webmanifest — konfigurasi PWA.
- sw.js — cache aplikasi.
- assets/icon.svg — ikon.
- apps-script/Code.gs — backend Apps Script demo.
- apps-script/appsscript.json — manifest Apps Script.
- docs/BLUEPRINT.md — blueprint inovasi.
- docs/MANUAL_BOOK.md — manual book.
- docs/APPS_SCRIPT_SETUP.md — petunjuk instalasi backend.
- .github/workflows/pages.yml — deployment Pages.

## Menjalankan lokal
Jalankan dari folder repository:
    python -m http.server 8000

Buka http://localhost:8000.

## Setup backend
Ikuti docs/APPS_SCRIPT_SETUP.md. Project Apps Script harus dibuat dan diotorisasi oleh pemilik akun Google. Jalankan setupDemoDatabase(), deploy sebagai Web App, lalu masukkan URL /exec pada menu Pengaturan Backend.

## Batas keamanan
**Versi ini masih prototipe. Jangan gunakan data penduduk sebenarnya.** Deployment Apps Script yang dapat dipanggil publik dapat dibaca/ditulis pihak lain. Validasi data demo bukan mekanisme autentikasi. Jangan masukkan NIK, nomor KK, alamat rinci, nomor telepon, foto dokumen, biometrik, atau data kesehatan. Jangan simpan rahasia/API key atau data pribadi pada GitHub.

Belum tersedia autentikasi/otorisasi produksi, pembatasan data berdasarkan wilayah, audit log server yang terverifikasi, enkripsi/retensi terkelola, backup/DR, notifikasi lintas instansi, atau integrasi SIAK.

## Deployment
Workflow GitHub Actions pada .github/workflows/pages.yml akan deploy ke GitHub Pages pada push ke main. Lihat tab Actions untuk status deployment.

## Regulasi
Katalog adalah rujukan awal. Verifikasi status berlaku, perubahan, pencabutan, dan peraturan daerah melalui JDIH resmi serta bagian hukum sebelum dijadikan SOP.
