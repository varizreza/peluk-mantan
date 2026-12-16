# Menyiapkan backend Apps Script PELUK MANTAN v0.3

Dokumen ini menyiapkan backend prototipe dengan data simulasi. PWA tetap di GitHub Pages. Produksi nantinya harus dipindahkan ke infrastruktur resmi Pemprov Kepri setelah persetujuan pemilik sistem, pengelola keamanan, dan dasar pemrosesan data tersedia.

## Arsitektur v0.3

- Frontend: GitHub Pages — https://varizreza.github.io/peluk-mantan/
- Backend prototipe: Google Apps Script Web App
- Penyimpanan prototipe: Google Sheets yang dibuat oleh script
- Data: hanya nama samaran dan data simulasi
- Koneksi: GET JSONP untuk ping/daftar kasus; POST text/plain untuk menyimpan kasus; frontend membaca ulang untuk verifikasi.

## A. Buat project Apps Script

1. Buka https://script.google.com/home/projects/create
2. Beri nama project: PELUK MANTAN Backend SIMULASI.
3. Buka file Code.gs, hapus isi contoh, lalu salin seluruh isi dari apps-script/Code.gs pada repository ini.
4. Buka Project Settings.
5. Aktifkan Show "appsscript.json" manifest file in editor.
6. Buka appsscript.json, ganti isinya dengan apps-script/appsscript.json dari repository.
7. Simpan project.

## B. Buat database simulasi

1. Pada dropdown fungsi di editor, pilih setupDemoDatabase.
2. Klik Run.
3. Berikan izin Google Sheets yang diminta.
4. Setelah berhasil, buka Execution log. Script mencatat tautan spreadsheet database simulasi.
5. Jangan masukkan data penduduk riil ke spreadsheet ini.

Fungsi ini membuat sheet Cases beserta header. Contoh kasus dapat dikirim dari menu backend PWA setelah deployment.

## C. Deploy sebagai Web App untuk demonstrasi

1. Klik Deploy → New deployment.
2. Pilih jenis Web app.
3. Description: PELUK MANTAN Demo API v0.3.
4. Execute as: Me (pemilik project).
5. Who has access: pilih akses yang sesuai kebijakan organisasi.

**Peringatan penting:** koneksi langsung dari GitHub Pages publik dengan endpoint Apps Script tanpa mekanisme identitas organisasi membuat endpoint demo dapat dipanggil orang lain. Jika memilih Anyone, siapa pun yang mengetahui URL dapat membaca/mengirim data simulasi. Backend hanya menerima nama samaran dengan pola Warga A, Anak B, Inisial C dan menolak kolom/format identitas yang berisiko, tetapi validasi itu bukan pengganti autentikasi. Jangan pernah menyimpan NIK, nomor KK, alamat rinci, nomor telepon, dokumen, foto, biometrik, atau data kesehatan di endpoint publik ini.

Untuk uji dengan data nyata, jangan gunakan deployment publik ini. Tunggu backend produksi dengan autentikasi dan kontrol akses resmi. Akses domain/akun terbatas lebih aman, tetapi koneksi browser lintas domain mungkin memerlukan login Google atau arsitektur perantara yang disetujui.

6. Klik Deploy dan selesaikan otorisasi.
7. Salin URL Web App yang berakhiran /exec. Jangan gunakan URL editor atau URL /dev.

Setiap kali Code.gs diperbarui, lakukan Deploy → Manage deployments → Edit → New version → Deploy agar Web App mengikuti kode terbaru.

## D. Hubungkan ke PWA

1. Buka https://varizreza.github.io/peluk-mantan/
2. Pilih menu Pengaturan Backend.
3. Tempel URL Web App /exec ke kolom URL Apps Script.
4. Klik Simpan URL.
5. Klik Tes koneksi. Hasil benar menampilkan nama aplikasi, versi 0.3.0, dan databaseReady: true.
6. Klik Gunakan Apps Script untuk mengubah sumber data aktif.
7. Klik Kirim data demo lokal ke Apps Script untuk mengirim contoh kasus awal.
8. Klik Ambil data dari Apps Script untuk membaca kembali kasus dari spreadsheet.

Jika tes menyatakan database belum siap, jalankan setupDemoDatabase() pada editor Apps Script. Jika endpoint berubah, periksa kembali URL di Manage deployments.

## E. Endpoint

### Ping
GET dengan parameter action=ping dan callback JSONP. Mengembalikan nama aplikasi, versi, mode simulasi, dan status kesiapan database.

### Daftar kasus
GET dengan parameter action=listCases dan callback JSONP. Mengembalikan daftar kasus simulasi.

### Simpan/perbarui kasus
POST body JSON:
    {
      "action": "upsertCase",
      "case": {
        "id": "PM-2026-001",
        "name": "Warga A (contoh)",
        "category": "Lansia",
        "region": "Kabupaten Bintan",
        "need": "Perekaman KTP-el",
        "status": "Baru",
        "companion": "Belum ditugaskan",
        "reporter": "Desa Contoh",
        "date": "16 Des 2026",
        "notes": "Contoh kebutuhan layanan."
      }
    }

Endpoint hanya menerima kolom yang ditentukan. PWA menggunakan POST text/plain tanpa membaca response langsung; setelah mengirim, PWA membaca ulang daftar kasus untuk memverifikasi data.

## F. Pemecahan masalah

- databaseReady false — jalankan setupDemoDatabase() dan pastikan izin Sheets diberikan.
- Script tidak ditemukan/404 — pastikan URL berakhiran /exec dan deployment jenis Web app.
- Tidak dapat membaca JSONP — periksa apakah URL deployment dapat dibuka tanpa halaman login. Deployment terbatas organisasi dapat memerlukan mekanisme autentikasi/integrasi berbeda.
- Kasus ditolak — gunakan nama samaran yang diawali Warga, Anak, Inisial, Contoh, Test, atau Simulasi; hindari data identitas dan deretan nomor panjang.
- Perubahan kode tidak terlihat — buat versi deployment baru lalu refresh PWA dengan hard reload.

## G. Batasan dan rencana produksi

Backend ini hanya demonstrasi. Ia tidak menyediakan autentikasi/otorisasi pengguna, peran kabupaten/kota, audit log terverifikasi, enkripsi/retensi terkelola untuk data kependudukan, SLA, backup/DR, integrasi SIAK, atau proses penerbitan dokumen.

Produksi wajib mencakup:
- Server dan database resmi Pemprov yang disetujui.
- Autentikasi identitas instansi dan MFA.
- Otorisasi server-side dan pembatasan wilayah/penugasan.
- Enkripsi, audit log, backup, retensi, pemusnahan, dan respons insiden.
- Penilaian dampak pelindungan data dan dasar pemrosesan yang sah.
- SOP dan perjanjian koordinasi/pertukaran data.
- Integrasi hanya melalui kanal/API resmi yang diberikan kewenangan.

GitHub Pages adalah frontend publik. Jangan simpan kredensial, API secret, spreadsheet ID, atau data penduduk pada repository.
