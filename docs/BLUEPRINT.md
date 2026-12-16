# BLUEPRINT INOVASI PELUK MANTAN

**Pendampingan Layanan Urusan Kependudukan untuk Masyarakat Rentan**  
Slogan: *Hadir Mendampingi, Memudahkan Administrasi Kependudukan.*

## 1. Ringkasan
PELUK MANTAN dirancang sebagai sistem pendataan proaktif, rujukan, penugasan pendamping, dan pemantauan kebutuhan administrasi kependudukan masyarakat yang mengalami hambatan akses layanan. Sistem membantu mengidentifikasi kebutuhan, menetapkan penanggung jawab, mengoordinasikan tindak lanjut dengan Disdukcapil kabupaten/kota, serta memantau hasil sampai dokumen diterima atau terdapat alasan penutupan yang tervalidasi.

Aplikasi ini bukan pengganti SIAK, bukan sistem penetapan identitas, dan bukan penerbit dokumen kependudukan.

## 2. Latar belakang dan tujuan
Warga yang membutuhkan dokumen kependudukan dapat menghadapi hambatan mobilitas, transportasi, komunikasi, kondisi sosial, bencana, keterbatasan akses wilayah kepulauan, atau tidak mengetahui prosedur layanan. Model pelayanan yang hanya menunggu warga datang berisiko tidak menjangkau kelompok tersebut.

Tujuan:
1. Mempermudah identifikasi dan pelaporan warga yang membutuhkan pendampingan.
2. Menetapkan petugas pendamping dan jejak tindak lanjut.
3. Mempermudah koordinasi desa/kelurahan, kabupaten/kota, provinsi, dan mitra.
4. Menyediakan data agregat untuk perencanaan jemput bola dan evaluasi.
5. Mengukur keberhasilan dari kebutuhan layanan yang ditangani, bukan hanya jumlah warga terdata.

## 3. Kelompok sasaran
Kategori prioritas operasional dapat mencakup lansia, penyandang disabilitas, orang dengan kondisi psikososial yang membutuhkan dukungan, orang terlantar, korban bencana, anak dengan hambatan pencatatan sipil, penduduk tanpa dokumen, serta warga wilayah terpencil/kepulauan.

**Pembedaan penting:** kategori prioritas operasional aplikasi tidak otomatis sama dengan klasifikasi hukum “Penduduk Rentan Administrasi Kependudukan” dalam Permendagri 96/2019. Kelayakan dan prosedur setiap kategori harus ditentukan berdasarkan ketentuan yang berlaku dan verifikasi instansi berwenang.

## 4. Prinsip desain
- Berorientasi pada kebutuhan warga dan aksesibilitas.
- Proaktif: pemerintah dapat menerima usulan dari jejaring lokal.
- Satu kasus memiliki petugas penanggung jawab.
- Minimasi data: kumpulkan data yang benar-benar dibutuhkan.
- Pembatasan akses berdasarkan tugas dan wilayah.
- Akuntabel: perubahan status memiliki waktu, aktor, dan alasan.
- Tidak menggantikan kewenangan dan sistem resmi Dukcapil.

## 5. Alur bisnis
1. **Pelaporan:** keluarga, desa/kelurahan, pendamping sosial, atau petugas mengusulkan kebutuhan dengan informasi minimum.
2. **Verifikasi awal:** admin memeriksa kejelasan laporan, lokasi, kategori, dan kebutuhan.
3. **Penugasan:** petugas pendamping ditetapkan; target waktu dan jadwal disepakati.
4. **Asesmen:** petugas mengidentifikasi hambatan dan dokumen yang diperlukan dengan persetujuan/dasar pemrosesan yang sah.
5. **Rujukan:** kebutuhan disampaikan ke Disdukcapil kabupaten/kota atau instansi terkait melalui prosedur resmi.
6. **Tindak lanjut:** petugas memperbarui status, kendala, dan langkah berikutnya.
7. **Penyerahan:** penerimaan dokumen dicatat aman oleh pihak berwenang.
8. **Penutupan:** kasus ditutup setelah kebutuhan terpenuhi atau dengan alasan tervalidasi.

### Status standar
Baru → Diverifikasi → Menunggu petugas → Dijadwalkan → Pendampingan → Dalam proses Dukcapil → Selesai. Status alternatif: Terkendala, Ditolak dengan alasan, atau Dirujuk ke instansi lain.

## 6. Modul
| Modul | Fungsi |
|---|---|
| Dashboard | Rekap kasus, status, tren, prioritas |
| Pelaporan | Menerima usulan warga/keluarga/perangkat desa |
| Verifikasi | Checklist dan hasil pemeriksaan |
| Manajemen kasus | Penugasan, status, catatan, tenggat |
| Data pendamping | Profil petugas, wilayah, beban tugas |
| Peta kasus | Sebaran agregat dan perencanaan kunjungan |
| Regulasi & Pedoman | Katalog, ringkasan, tautan, riwayat verifikasi |
| Notifikasi | Pengingat tugas dan perubahan status |
| Laporan | Rekap kinerja dan ekspor agregat |
| Audit | Catatan akses dan perubahan data |

## 7. Hak akses yang disarankan
| Peran | Akses |
|---|---|
| Superadmin | Konfigurasi sistem dan manajemen akun |
| Admin Provinsi | Monitoring agregat provinsi, koordinasi, pembinaan, laporan |
| Admin Kabupaten/Kota | Verifikasi dan penanganan kasus wilayahnya |
| Petugas pendamping | Kasus yang ditugaskan, asesmen, kunjungan, tindak lanjut |
| Desa/Kelurahan | Pengajuan dan pemantauan usulan wilayahnya |
| Pelapor/keluarga | Nomor tiket dan status terbatas melalui mekanisme aman |

Peran harus ditegakkan di server untuk setiap permintaan, bukan sekadar pilihan tampilan.

## 8. Rancangan data
- **users:** id, nama akun, peran, instansi, wilayah, status akun.
- **reports:** id laporan, sumber, tanggal, kategori kebutuhan, ringkasan, wilayah, persetujuan/dasar pemrosesan.
- **cases:** id kasus, report_id, status, prioritas, unit penanggung jawab, assigned_to, tanggal mulai/selesai.
- **assessments:** case_id, tanggal, petugas, hasil asesmen minimum, kebutuhan, kendala.
- **activities:** case_id, waktu, aktor, jenis kegiatan, catatan non-sensitif.
- **referrals:** case_id, instansi tujuan, tanggal rujukan, nomor referensi yang diizinkan, status.
- **documents:** metadata dokumen, status penyerahan, lokasi penyimpanan aman; jangan menyimpan file terbuka pada frontend.
- **regulations:** nomor, judul, kategori, status verifikasi, tanggal pemeriksaan, sumber resmi, relasi perubahan.
- **audit_logs:** aktor, tindakan, objek, waktu, hasil, konteks minimum.

Jangan gunakan NIK sebagai primary key publik atau bagian URL/tiket. Kumpulkan pengenal penduduk hanya pada tahap dan sistem yang berwenang, berdasarkan kebutuhan dan dasar pemrosesan yang sah.

## 9. Dashboard dan indikator
Indikator yang disarankan:
- Warga/kasus diusulkan dan diverifikasi.
- Persentase kasus dengan pendamping.
- Persentase kasus selesai dan bukti serah terima tercatat.
- Median waktu laporan sampai verifikasi, penugasan, dan penyelesaian.
- Kasus tertunda dan alasan kendala.
- Cakupan wilayah/kategori berdasarkan data agregat.
- Kepuasan penerima layanan.

Definisi pembilang, penyebut, periode, dan sumber data harus konsisten. Jangan menyamakan kasus selesai dengan dokumen terbit bila bukti penerimaan belum tercatat.

## 10. Regulasi dan tata kelola
Katalog regulasi nasional awal:
1. UU 23/2006 tentang Administrasi Kependudukan sebagaimana diubah UU 24/2013.
2. PP 40/2019 tentang Pelaksanaan UU Administrasi Kependudukan.
3. Perpres 96/2018 tentang Persyaratan dan Tata Cara Pendaftaran Penduduk dan Pencatatan Sipil.
4. Permendagri 96/2019 tentang Pendataan dan Penerbitan Dokumen Kependudukan bagi Penduduk Rentan Administrasi Kependudukan.
5. Permendagri 108/2019 tentang Peraturan Pelaksanaan Perpres 96/2018.
6. Permendagri 109/2019 tentang Formulir dan Buku yang Digunakan dalam Administrasi Kependudukan sebagaimana diubah Permendagri 6/2026.
7. Permendagri 7/2019 sebagaimana diubah Permendagri 2/2023 tentang Pelayanan Adminduk Secara Daring.
8. Permendagri 95/2019 tentang Sistem Informasi Administrasi Kependudukan.
9. Permendagri 102/2019 sebagaimana diubah Permendagri 17/2023 tentang Pemberian Hak Akses dan Pemanfaatan Data Kependudukan.
10. UU 27/2022 tentang Pelindungan Data Pribadi.
11. UU 8/2016 tentang Penyandang Disabilitas.

Daftar ini adalah titik awal, bukan daftar hukum lengkap. Verifikasi status, perubahan, pencabutan, dan aturan daerah melalui JDIH resmi serta bagian hukum sebelum menetapkan SOP.

## 11. Pembagian peran pemerintahan
Desain provinsi memfasilitasi koordinasi, pembinaan, supervisi, agregasi, dan evaluasi lintas kabupaten/kota sesuai kewenangan. Verifikasi pelayanan dan penerbitan dokumen dilakukan instansi yang berwenang menurut ketentuan adminduk. Kasus bencana mengikuti skala kejadian dan mekanisme koordinasi yang ditetapkan peraturan.

## 12. Keamanan dan pelindungan data
- Inventarisasi data dan penilaian dampak pelindungan data sebelum produksi.
- Tentukan dasar pemrosesan dan pemberitahuan yang sesuai konteks.
- Least privilege, autentikasi kuat, enkripsi saat transit/tersimpan, dan manajemen kunci.
- Pisahkan data identitas dari statistik dashboard.
- Audit log, retensi/pemusnahan, backup, respons insiden, dan pengujian keamanan.
- Jangan unggah dokumen sensitif ke repositori GitHub atau penyimpanan publik.
- Gunakan data simulasi/anonim untuk pengembangan dan demonstrasi.

## 13. Teknologi dan tahapan
PWA dapat menjadi frontend lintas perangkat. Backend produksi harus berada pada infrastruktur yang disetujui pemerintah, mempunyai basis data terkelola, API terautentikasi, kontrol akses server-side, audit, dan pemulihan bencana. GitHub Pages hanya host frontend statis dan tidak boleh menyimpan rahasia atau data warga.

Tahapan:
- **MVP:** pelaporan, verifikasi, kasus, katalog regulasi dengan data simulasi.
- **Pilot:** uji proses terkendali, data dan keamanan sesuai persetujuan.
- **Produksi:** backend, autentikasi, peran server-side, audit, perlindungan data, integrasi resmi.
- **Perluasan:** peta agregat, notifikasi, integrasi lintas wilayah, analitik.

## 14. Risiko dan mitigasi
| Risiko | Mitigasi |
|---|---|
| Data pribadi tersebar | Minimasi data, enkripsi, akses berbasis tugas |
| Kewenangan tumpang tindih | SOP, matriks peran, rujukan resmi |
| Status tidak diperbarui | Penanggung jawab, pengingat, audit |
| Koneksi wilayah terbatas | Offline-first dengan sinkronisasi tervalidasi |
| Regulasi berubah | Admin regulasi, tanggal verifikasi, riwayat |
| Angka dashboard menyesatkan | Definisi indikator dan metadata sumber |

## 15. Keputusan sebelum produksi
1. Penetapan pemilik proses dan unit pengelola.
2. SOP lintas provinsi/kabupaten/kota.
3. Kategori sasaran dan kriteria prioritas.
4. Dasar hukum dan perjanjian pertukaran data.
5. Infrastruktur dan penanggung jawab keamanan.
6. Katalog regulasi yang diverifikasi.
7. Indikator, target, dan mekanisme evaluasi.


## 17. Implementasi hybrid v0.3
Arsitektur prototipe:
- GitHub Pages menyajikan PWA statis.
- Apps Script Web App menyediakan endpoint demo ping, listCases, dan upsertCase.
- Google Sheets menyimpan data kasus simulasi.
- Frontend dapat menggunakan penyimpanan lokal browser atau backend Apps Script melalui menu Pengaturan Backend.

PWA menyimpan URL endpoint pada localStorage browser. Endpoint GET memakai JSONP agar frontend statis dapat membaca status dan daftar kasus. Endpoint POST menerima payload JSON bertipe text/plain, lalu frontend membaca ulang data untuk memverifikasi penulisan.

### Batas prototipe
- Deployment Apps Script belum dibuat otomatis; pemilik akun perlu membuat project, menjalankan setupDemoDatabase(), memberi izin, dan membuat deployment Web App.
- Tidak ada login, autentikasi identitas, atau otorisasi peran yang sebenarnya.
- Endpoint demo yang dapat diakses publik berpotensi dibaca/ditulis orang lain; hanya boleh memakai data simulasi.
- Validasi pola nama samaran dan penolakan kolom berisiko bukan pengganti kontrol akses.
- Belum ada sinkronisasi konflik multi-user yang canggih, histori perubahan lengkap, backup/DR, maupun SLA.

## 18. Jalur migrasi ke server resmi Pemprov
Sebelum produksi:
1. Tetapkan pemilik layanan, pemilik data, pengelola aplikasi, dan penanggung jawab keamanan.
2. Inventarisasi data dan tujuan pemrosesan; minimalkan atribut.
3. Lakukan penilaian dampak pelindungan data dan tentukan dasar pemrosesan yang sah.
4. Susun SOP dan matriks kewenangan provinsi, kabupaten/kota, desa/kelurahan, serta pendamping.
5. Bangun backend pada infrastruktur resmi dengan autentikasi dan MFA.
6. Terapkan otorisasi server-side per peran, unit, wilayah, serta penugasan kasus.
7. Terapkan enkripsi, audit log append-only, backup, pemulihan bencana, retensi, dan penghapusan.
8. Sediakan API resmi dan mekanisme integrasi yang disetujui. Jangan mengakses SIAK melalui jalur tidak resmi.
9. Lakukan uji keamanan, uji aksesibilitas, uji beban, uji pemulihan, dan pilot terbatas.
10. Migrasikan hanya data yang memiliki dasar pemrosesan yang sah; hapus data simulasi setelah uji selesai.

Google Sheets/Apps Script tidak menjadi database produksi untuk data adminduk pada rancangan ini. Server resmi harus menjadi sumber data utama setelah melalui persetujuan dan pengujian.


## Arsitektur hybrid v0.3
- GitHub Pages menyediakan frontend PWA statis.
- Google Apps Script Web App menjadi API prototipe.
- Google Sheets menjadi penyimpanan kasus simulasi.
- Pengaturan Backend memungkinkan URL endpoint disimpan di browser, dites, dan dipilih sebagai sumber data.
- GET JSONP digunakan untuk ping dan membaca daftar kasus; POST text/plain digunakan untuk upsert kasus lalu diverifikasi dengan pembacaan ulang.

### Kontrak endpoint demo
- GET action=ping — versi aplikasi dan kesiapan database.
- GET action=listCases — daftar kasus simulasi.
- POST action=upsertCase — tambah/perbarui kasus berdasarkan nomor kasus.

## Risiko dan batasan backend demo
Endpoint Web App yang dipublikasikan dapat diakses pihak lain sesuai pengaturan deployment. Validasi format data demo bukan autentikasi atau otorisasi. Hanya gunakan alias dan data sintetis. Jangan memproses NIK, KK, nama lengkap, alamat rinci, data kesehatan, biometrik, dokumen, atau data riil lainnya.

Apps Script/Sheets tidak ditetapkan sebagai database produksi. Backend tidak mempunyai kontrol akses per wilayah, identitas pengguna, audit log tahan manipulasi, SLA, backup/DR, atau integrasi SIAK.

## Jalur migrasi produksi
Lihat [PRODUCTION_MIGRATION.md](./PRODUCTION_MIGRATION.md). Produksi wajib menggunakan infrastruktur resmi Pemprov, autentikasi dan otorisasi server-side, enkripsi, audit, backup/DR, retensi, penilaian dampak pelindungan data, SOP, dan persetujuan integrasi oleh pihak berwenang.
