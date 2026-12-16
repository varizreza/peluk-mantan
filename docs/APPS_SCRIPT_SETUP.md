# Menyiapkan backend Apps Script PELUK MANTAN v0.4

Dokumen ini menyiapkan backend prototipe dengan data simulasi. PWA tetap di GitHub Pages. Produksi nantinya harus dipindahkan ke infrastruktur resmi Pemprov Kepri setelah persetujuan pemilik sistem, pengelola keamanan, dan dasar pemrosesan data tersedia.

## Arsitektur v0.4

- Frontend: GitHub Pages. Backend: Apps Script Web App. Penyimpanan: sheet `Cases` dan `Users`.
- Semua data dan sandi dikirim lewat POST; GET hanya untuk ping.
- Data tetap hanya nama samaran dan data simulasi.

## Memperbarui dari v0.4

1. Ganti isi Code.gs di editor dengan versi terbaru, lalu simpan.
2. Jalankan setupDemoDatabase() sekali. Data kasus lama tidak dihapus; kolom baru ditambahkan di belakang.
3. Catat sandi superadmin dari Execution log.
4. Deploy → Manage deployments → Edit → New version → Deploy (URL tetap sama).

Kasus lama tidak punya pembuat atau petugas, sehingga hanya terlihat oleh admin.

## A. Buat project Apps Script

1. Buka https://script.google.com/home/projects/create
2. Beri nama project: PELUK MANTAN Backend SIMULASI.
3. Buka file Code.gs, hapus isi contoh, lalu salin seluruh isi dari apps-script/Code.gs pada repository ini.
4. Buka Project Settings.
5. Aktifkan Show "appsscript.json" manifest file in editor.
6. Buka appsscript.json, ganti isinya dengan apps-script/appsscript.json dari repository.
7. Simpan project.

## B. Buat database simulasi

1. Pilih fungsi setupDemoDatabase lalu klik Run, dan berikan izin Google Sheets.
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

## D. Hubungkan ke PWA

1. Menu Pengaturan Backend → tempel URL /exec → Simpan URL → Tes koneksi.
2. Klik Gunakan Apps Script, lalu masuk sebagai `superadmin`.
3. Ganti sandi (klik nama akun di kanan atas).
4. Buat akun di menu Kelola Akun.

## E. Hak akses

| Peran | Melihat | Membuat laporan | Mengubah |
|---|---|---|---|
| Admin Provinsi | semua | semua wilayah | status, pendamping, prioritas, tenggat, jadwal, akun |
| Admin Kab/Kota | wilayahnya | wilayahnya | status, pendamping, prioritas, tenggat, jadwal |
| Petugas | kasus yang ditugaskan | — | status, jadwal, catatan |
| Desa/Kelurahan | usulannya sendiri | wilayahnya | — |

## F. API (POST, body JSON text/plain)

`ping`, `login`, `logout`, `me`, `changePassword`, `listCases`, `createCase`, `updateCase`, `listUsers`, `saveUser`. Selain ping dan login, sertakan `token` (berlaku 6 jam).

## G. Pemecahan masalah

- "Backend masih versi lama": deploy ulang dengan New version.
- databaseReady false: jalankan setupDemoDatabase().
- Akun terkunci: 5 kali gagal, tunggu 15 menit.
- "Kasus sudah diubah pengguna lain": muat ulang lalu ulangi perubahan.

## H. Produksi

Lihat [PRODUCTION_MIGRATION.md](./PRODUCTION_MIGRATION.md).
