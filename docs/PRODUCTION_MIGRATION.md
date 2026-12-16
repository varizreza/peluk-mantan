# Jalur Migrasi PELUK MANTAN ke Server Resmi Pemprov Kepri

## Tujuan
Google Apps Script + Sheets pada v0.3 hanya untuk data sintetis dan pengujian alur. Infrastruktur resmi Pemprov menjadi target produksi setelah disetujui pengelola sistem, pemilik data, unit hukum, dan penanggung jawab keamanan.

## Gerbang tata kelola
Sebelum data riil diproses:
1. Tetapkan pemilik proses, pengendali data, pengelola aplikasi, dan penanggung jawab keamanan.
2. Dokumentasikan tujuan dan dasar pemrosesan data pribadi.
3. Inventarisasi kategori data, alur akses, retensi, serta pihak penerima/pengolah.
4. Lakukan penilaian dampak pelindungan data bila pemrosesan berisiko tinggi.
5. Tetapkan SOP dan pembagian tugas provinsi/kabupaten/kota/desa.
6. Dapatkan persetujuan dan mekanisme integrasi dengan sistem resmi.

## Arsitektur produksi
- Frontend PWA dapat tetap menggunakan GitHub Pages hanya untuk data publik/statistik non-sensitif, atau dipindahkan ke domain resmi Pemprov.
- Backend/API ditempatkan pada infrastruktur resmi dengan TLS, autentikasi, otorisasi server-side, validasi, rate limiting, dan proteksi aplikasi.
- Gunakan SSO pemerintah bila tersedia, MFA untuk administrator/petugas, siklus offboarding akun, dan pengelolaan sesi.
- Database relasional terkelola pada jaringan privat, enkripsi, backup, pemulihan, pemantauan, dan retensi.
- Audit log append-only/tahan manipulasi untuk akses dan perubahan sensitif.
- Integrasi hanya melalui API resmi serta persetujuan instansi berwenang. Jangan scraping atau memakai kredensial pribadi untuk mengambil data SIAK.

## Kontrol minimum
- Peran dan cakupan wilayah diverifikasi oleh server untuk setiap endpoint.
- Pisahkan data identitas dari data operasional; dashboard pimpinan memakai agregasi.
- Terapkan minimasi data dan least privilege.
- Enkripsi saat transit dan tersimpan, manajemen kunci, dan pemisahan lingkungan dev/test/prod.
- Validasi file, ukuran, tipe, malware scanning, serta penyimpanan dokumen pada repositori privat terkontrol.
- Terapkan retensi dan pemusnahan aman, backup teruji, dan respons insiden.
- Lakukan penilaian keamanan, uji penetrasi, uji aksesibilitas, dan uji beban sebelum go-live.

## Strategi migrasi
1. Bekukan dan arsipkan data sintetis demo.
2. Tetapkan skema dan klasifikasi data produksi.
3. Bangun API dengan kontrak sepadan: ping, listCases, createCase, updateCase, listRegulations.
4. Tambahkan autentikasi dan otorisasi berdasarkan peran, instansi, wilayah, dan penugasan.
5. Ubah konfigurasi frontend agar memakai API produksi dan token sesi yang dikelola aman; jangan hardcode secret di JavaScript publik.
6. Jalankan pilot terbatas setelah gerbang tata kelola terpenuhi.
7. Uji rekonsiliasi, audit, backup/restore, keamanan, dan prosedur downtime.
8. Hentikan endpoint demo publik dan hapus data simulasi dari spreadsheet setelah evaluasi.

## Kriteria go-live
- Persetujuan pemilik proses/data dan keamanan.
- SOP serta mekanisme integrasi berlaku.
- Autentikasi, otorisasi, audit, retensi, enkripsi, backup/DR, monitoring, dan respons insiden diuji.
- Pengujian aksesibilitas dan uji pengguna diselesaikan.
- Tidak ada data pribadi pada repositori publik, log, atau analitik frontend.
- Ada dukungan operasional, pemeliharaan, dan penanganan insiden.
