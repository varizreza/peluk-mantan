# MANUAL BOOK PELUK MANTAN

**Pendampingan Layanan Urusan Kependudukan untuk Masyarakat Rentan**  
Versi prototipe: 0.2

## 1. Tentang aplikasi
PELUK MANTAN adalah prototipe web untuk memperagakan proses pelaporan, pencatatan, pemantauan pendampingan, dan penelusuran regulasi terkait administrasi kependudukan bagi masyarakat yang membutuhkan dukungan akses layanan.

Aplikasi belum terhubung dengan server pemerintah, SIAK, database bersama, atau akun pengguna sebenarnya. Data yang ditambahkan tersimpan pada browser/perangkat yang digunakan.

> **Peringatan:** Gunakan data simulasi. Jangan memasukkan NIK, nomor KK, alamat lengkap, foto KTP/KK/akta, biometrik, data kesehatan, atau informasi pribadi warga sebenarnya.

## 2. Membuka aplikasi
1. Buka URL GitHub Pages setelah deployment selesai.
2. Aplikasi menampilkan Dashboard.
3. Pada komputer, menu tersedia di sisi kiri.
4. Pada telepon, tekan tombol ☰ untuk membuka navigasi.
5. Untuk memasang sebagai PWA, gunakan menu Install App pada browser yang mendukung.

Untuk menjalankan secara lokal:
\`\`\`bash
python -m http.server 8000
\`\`\`
Buka http://localhost:8000.

## 3. Dashboard
Dashboard menampilkan empat indikator yang dihitung dari kasus pada browser:
- Warga terdata: jumlah kasus pada penyimpanan lokal.
- Kasus berjalan: kasus yang belum berstatus Selesai.
- Dokumen selesai: jumlah kasus berstatus Selesai.
- Perlu perhatian: kasus berstatus Terkendala.

Kasus yang perlu ditindaklanjuti menampilkan kasus belum selesai. Rujukan cepat menampilkan beberapa peraturan. Banner menyoroti Permendagri 6/2026. Data awal bersifat ilustratif, bukan statistik layanan pemerintah.

## 4. Membuat laporan warga
1. Pilih **Pelaporan Warga**.
2. Tekan **Laporan baru**.
3. Isi nama contoh/inisial, kategori, kabupaten/kota, dan kebutuhan adminduk.
4. Isi pelapor/instansi pengusul jika diperlukan.
5. Isi catatan umum tanpa data sensitif.
6. Tekan **Simpan laporan**.

Aplikasi membuat nomor contoh berformat PM-TAHUN-NOMOR dan status awal **Baru**. Laporan tersimpan pada localStorage perangkat saat ini.

Kategori prototipe: lansia, penyandang disabilitas, ODGJ/kondisi psikososial, orang terlantar, korban bencana, anak rentan, wilayah terpencil/kepulauan, belum memiliki dokumen, dan lainnya. Kategori ini bukan penetapan otomatis status hukum seseorang.

## 5. Meninjau laporan
1. Buka **Pelaporan Warga**.
2. Gunakan kotak pencarian untuk mencari nomor, nama contoh, atau wilayah.
3. Gunakan filter status.
4. Tekan **Detail** untuk melihat ringkasan.

## 6. Mengelola kasus
1. Buka **Manajemen Kasus**.
2. Cari nomor kasus atau pendamping.
3. Pilih filter status bila diperlukan.
4. Tekan **Kelola**.
5. Periksa kategori, kebutuhan, pelapor, pendamping, tanggal, dan catatan.
6. Pilih status terbaru.
7. Tambahkan catatan tindak lanjut tanpa data sensitif.
8. Tekan **Simpan**.

### Arti status
| Status | Arti |
|---|---|
| Baru | Laporan baru masuk |
| Diverifikasi | Pemeriksaan awal selesai |
| Menunggu petugas | Belum ditetapkan pendamping |
| Dijadwalkan | Kunjungan/tindak lanjut dijadwalkan |
| Pendampingan | Petugas sedang mendampingi |
| Dalam proses Dukcapil | Sedang diproses instansi pelaksana |
| Selesai | Kebutuhan dinyatakan selesai dan diverifikasi |
| Terkendala | Ada hambatan yang memerlukan tindak lanjut |

Dalam produksi, perubahan status harus mencatat aktor, waktu, alasan, dan bukti relevan. Status Selesai idealnya memiliki bukti dokumen diserahkan kepada warga atau pihak yang berhak.

## 7. Ekspor data
1. Buka **Manajemen Kasus**.
2. Tekan **Ekspor CSV**.
3. Browser mengunduh \`peluk-mantan-data-simulasi.csv\`.

Periksa isi file sebelum membagikannya. Ekspor hanya untuk data simulasi. Prototipe tidak menerapkan kontrol akses ekspor.

## 8. Regulasi & Pedoman
1. Pilih **Regulasi & Pedoman**.
2. Cari nomor peraturan, judul, atau kata kunci.
3. Pilih kategori.
4. Tekan **Detail** pada kartu peraturan.
5. Baca ringkasan dan hubungan perubahan.
6. Tekan **Buka sumber resmi** untuk memeriksa naskah pada portal JDIH/BPK.

Katalog adalah referensi awal. Periksa status berlaku, perubahan, pencabutan, dan aturan pelaksana terbaru. Untuk SOP, minta verifikasi bagian hukum/pejabat berwenang. Sistem produksi perlu mencatat tanggal pemeriksaan dan pemeriksa.

## 9. Mode peran
Pilihan Admin Provinsi, Admin Kabupaten/Kota, Petugas Pendamping, dan Desa/Kelurahan hanya simulasi tampilan. Pilihan ini **tidak membatasi data atau hak akses**. Jangan gunakan prototipe untuk operasi yang memerlukan kontrol akses.

## 10. Penyimpanan dan reset data
Data kasus disimpan di localStorage browser dan tidak otomatis tersinkron antarperangkat. Menghapus data situs/browser dapat menghilangkan data prototipe.

Untuk menghapus data simulasi: buka Developer Tools → Application/Storage → Local Storage pada domain aplikasi, kemudian hapus:
- \`pm_cases\`
- \`pm_activity\`

Lakukan hanya pada data demonstrasi. Tidak tersedia pemulihan data setelah dihapus.

## 11. Masalah umum
**Halaman tidak terbuka:** pastikan URL GitHub Pages benar dan workflow deployment berhasil.

**Perubahan tidak terlihat pada perangkat lain:** normal, karena penyimpanan masih lokal.

**Aplikasi tidak dapat dibuka offline:** buka sekali saat online agar service worker menyimpan file inti. Tautan regulasi tetap memerlukan internet.

**PWA belum bisa dipasang:** gunakan browser yang mendukung instalasi dan pastikan halaman memakai HTTPS.

**Data hilang:** data tersimpan di browser yang sama; prototipe tidak menyediakan backup cloud.

## 12. Batasan keamanan dan operasional
Versi ini tidak memiliki backend terpusat, autentikasi, otorisasi server-side, enkripsi penyimpanan server, audit log, backup terkelola, validasi identitas, integrasi SIAK, atau notifikasi lintas instansi.

Sebelum pilot dengan data riil, siapkan dasar pemrosesan yang sah, pemberitahuan privasi, pembatasan akses, penilaian dampak pelindungan data, keamanan perangkat, retensi/pemusnahan, penanganan insiden, SOP, dan persetujuan integrasi dari instansi berwenang.

## 13. Kontak dan pengelola
Nama perangkat daerah, unit pengelola, kontak layanan, dan versi SOP harus diisi serta disahkan oleh instansi pemilik proses sebelum aplikasi dipublikasikan sebagai layanan resmi.


## 14. Pengaturan Backend v0.3

Menu **Pengaturan Backend** digunakan untuk menghubungkan PWA dengan Apps Script backend khusus data simulasi.

### Menyimpan URL Web App
1. Buka menu Pengaturan Backend.
2. Tempel URL Web App Google Apps Script yang berakhiran /exec.
3. Tekan Simpan URL.
4. Tekan Tes koneksi.
5. Respons yang benar menampilkan PELUK MANTAN versi 0.3.0 dan status database siap.

URL disimpan pada localStorage browser saat ini, bukan di repository GitHub.

### Mengaktifkan Apps Script
1. Pastikan tes koneksi menyatakan database siap.
2. Tekan Gunakan Apps Script.
3. Jika spreadsheet memiliki data, PWA memuat daftar kasus dari backend.
4. Jika spreadsheet masih kosong, kirim contoh data dari browser melalui tombol Kirim data demo lokal ke Apps Script.

### Sinkronisasi
- **Kirim data demo lokal:** mengirim kasus lokal satu per satu ke spreadsheet dengan nomor kasus sebagai kunci upsert. Kasus dengan ID yang sama akan diperbarui.
- **Ambil data dari Apps Script:** mengganti daftar kasus lokal dengan daftar kasus pada spreadsheet backend. Simpan ekspor CSV terlebih dahulu bila diperlukan.
- **Gunakan lokal:** mengembalikan sumber data ke browser saat ini.

PWA memverifikasi penyimpanan dengan membaca ulang daftar kasus dari Apps Script. POST menggunakan permintaan no-cors dan hasilnya diverifikasi melalui endpoint daftar kasus.

### Cara menyiapkan project Apps Script
Ikuti dokumen lengkap APPS_SCRIPT_SETUP.md. Ringkasnya:
1. Buat project Apps Script baru.
2. Salin apps-script/Code.gs dan apps-script/appsscript.json dari GitHub.
3. Jalankan setupDemoDatabase() dan berikan izin Google Sheets.
4. Deploy sebagai Web App, salin URL /exec.
5. Tempel URL tersebut pada Pengaturan Backend PWA.

### Pembatasan data pada backend demo
Backend menerima bentuk kasus yang ditentukan, wilayah contoh Kepulauan Riau, status yang tersedia, dan nama samaran yang diawali Warga, Anak, Inisial, Contoh, Test, atau Simulasi. Endpoint menolak kolom tak dikenal dan sejumlah pola data sensitif. Pembatasan ini hanya pengaman tambahan untuk demonstrasi, bukan jaminan anonimisasi maupun keamanan data produksi.

Jika deployment Web App diatur untuk akses publik, siapa pun yang mengetahui URL dapat mencoba membaca atau mengirim data demo. Jangan pernah menggunakan data penduduk sebenarnya pada endpoint ini. Untuk data nyata, hentikan penggunaan backend demo dan gunakan infrastruktur resmi dengan autentikasi, otorisasi server-side, audit, dan persetujuan instansi.


## Pengaturan Backend v0.3

Menu **Pengaturan Backend** menghubungkan PWA dengan Apps Script demo. URL deployment yang diberikan pengelola sudah diisi sebagai nilai awal, tetapi koneksi tidak aktif sampai pengguna melakukan tes dan memilih sumber data.

### Menyimpan dan menguji koneksi
1. Buka menu **Pengaturan Backend**.
2. Pastikan URL Web App berakhiran /exec. URL default sudah disiapkan; ganti hanya bila deployment berubah.
3. Klik **Simpan URL**.
4. Klik **Tes koneksi**.
5. Respons yang benar menampilkan PELUK MANTAN versi 0.3.0 serta status database siap.

### Mengaktifkan Apps Script
1. Pastikan tes koneksi berhasil.
2. Klik **Gunakan Apps Script**.
3. PWA akan membaca data kasus dari spreadsheet demo.
4. Untuk mengirim data lokal, gunakan **Kirim data demo lokal ke Apps Script**.
5. Untuk mengambil ulang data, gunakan **Ambil data dari Apps Script**.
6. Tekan **Gunakan lokal** untuk kembali ke penyimpanan browser.

### Catatan sinkronisasi
- Pengiriman melakukan upsert berdasarkan nomor kasus.
- Setelah mengirim, PWA membaca ulang daftar kasus untuk memverifikasi bahwa data tersimpan.
- Pengambilan data mengganti daftar kasus pada browser dengan data server; ekspor CSV terlebih dahulu jika perlu.
- URL backend disimpan di localStorage browser, bukan ditulis sebagai kredensial rahasia di repository.

### Setup Apps Script
Ikuti [APPS_SCRIPT_SETUP.md](./APPS_SCRIPT_SETUP.md). Salin Code.gs dan appsscript.json ke project Apps Script, jalankan setupDemoDatabase(), lalu deploy sebagai Web App versi terbaru.

### Data yang diizinkan
Gunakan nama samaran seperti Warga A (contoh), Anak B (contoh), atau Inisial C. Hanya data simulasi. Jangan masukkan NIK, KK, nomor telepon, alamat lengkap, dokumen, data kesehatan, biometrik, atau identitas riil. Endpoint publik dapat dipanggil orang lain.

### Batasan
Backend demo belum memiliki login, autentikasi identitas, otorisasi peran/wilayah, audit log produksi, backup/DR, atau integrasi SIAK. Jangan gunakan untuk layanan dengan data riil.
