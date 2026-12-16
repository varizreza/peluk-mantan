# Menyiapkan backend Apps Script PELUK MANTAN v0.4

Dokumen ini menyiapkan backend prototipe dengan data simulasi. PWA tetap di GitHub Pages. Produksi nantinya harus dipindahkan ke infrastruktur resmi Pemprov Kepri setelah persetujuan pemilik sistem, pengelola keamanan, dan dasar pemrosesan data tersedia.

## Versi 1.0

- Backend: Apps Script Web App; sheet `Cases`, `Users`, `Audit`.
- NIK dienkripsi; kunci `PELUK_MANTAN_SECRET` ada di Script Properties. **Bila kunci hilang, NIK dan PIN tidak dapat dipulihkan.** Simpan salinannya di tempat aman.
- Jangan bagikan spreadsheet atau akses editor. Editor project dapat membaca kunci.

## Memperbarui dari v0.4

1. Ganti isi Code.gs, simpan, lalu jalankan setupDatabase() sekali.
2. Deploy → Manage deployments → Edit → Version: New version. Execute as: Me. Akses: Anyone (Siapa saja).
3. Gabungkan kode frontend ke main.
4. Data uji di spreadsheet tidak terhapus otomatis; hapus barisnya (kecuali header) sebelum memakai data asli.

## A. Buat project Apps Script

1. Buka https://script.google.com/home/projects/create
2. Beri nama project: PELUK MANTAN Backend SIMULASI.
3. Buka file Code.gs, hapus isi contoh, lalu salin seluruh isi dari apps-script/Code.gs pada repository ini.
4. Buka Project Settings.
5. Aktifkan Show "appsscript.json" manifest file in editor.
6. Buka appsscript.json, ganti isinya dengan apps-script/appsscript.json dari repository.
7. Simpan project.

## B. Buat database simulasi

1. Pilih fungsi setupDatabase lalu klik Run, dan berikan izin Google Sheets.
2. Buka Execution log: catat **sandi sementara superadmin**.
3. Bila sandi terlupa, jalankan resetSuperadminPassword().

## C. Deploy sebagai Web App untuk demonstrasi

1. Klik Deploy → New deployment.
2. Pilih jenis Web app.
3. Description: PELUK MANTAN Demo API v0.4.
4. Execute as: Me (pemilik project).
5. Who has access: pilih akses yang sesuai kebijakan organisasi.

Agar aplikasi di GitHub Pages dapat memanggil backend, pilih akses **Anyone**. Data dilindungi login, tetapi ini tetap prototipe: tanpa MFA, audit tahan manipulasi, atau backup. Jangan simpan data warga sebenarnya. Siapa pun yang punya akses ke spreadsheet dapat membaca datanya, jadi jangan dibagikan.

6. Klik Deploy dan selesaikan otorisasi.
7. Salin URL Web App yang berakhiran /exec. Jangan gunakan URL editor atau URL /dev.

Setiap kali Code.gs diperbarui, lakukan Deploy → Manage deployments → Edit → New version → Deploy agar Web App mengikuti kode terbaru.

## D. Hubungkan dan hak akses

Pengaturan Backend → isi URL /exec → Tes koneksi → masuk. Sandi awal wajib diganti.

| Peran | Kasus | Isi NIK | Lihat NIK (PIN) |
|---|---|---|---|
| Admin Provinsi | semua | ya | ya |
| Admin Kab/Kota | wilayahnya | ya | ya |
| Petugas | yang ditugaskan | ya | ya |
| Desa/Kelurahan | usulannya | hanya bila kosong | tidak |

PIN 6 angka dibuat tiap pengguna; 5 kali salah terkunci 15 menit. Akses NIK tercatat di sheet Audit.

## E. Sebelum memakai data asli

- Persetujuan instansi, dasar pemrosesan, dan penilaian dampak pelindungan data.
- Gunakan akun Google milik instansi, bukan pribadi.
- Cadangan berkala (belum otomatis).
- Migrasi ke server resmi: [PRODUCTION_MIGRATION.md](./PRODUCTION_MIGRATION.md).
