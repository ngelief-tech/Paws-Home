# PawsHome

Website satu halaman untuk melihat katalog anjing dan kucing, membuka profil, dan mencoba formulir pengajuan adopsi.

Buka folder PawsHome di VS Code, klik kanan index.html, lalu pilih Open with Live Server. Katalog dimuat dari data/animals.json. Foto profil menggunakan sumber eksternal. Formulir pada versi ini merupakan simulasi dan belum mengirimkan data ke pengelola.

## Revisi berdasarkan panduan UAS

| Perbaikan | Sebelum | Sesudah |
|---|---|---|
| Foto katalog | Titan dan Nala mengandalkan URL eksternal yang dilaporkan gagal tampil | Kedua profil memakai URL foto pengganti dari Wikimedia Commons pada kartu serta detail |
| Akses keyboard | Dialog belum mengelola fokus | Fokus masuk ke dialog, Tab berputar di dalam dialog, Escape menutupnya |
| Alur pengajuan | Formulir berhenti pada konfirmasi singkat | Riwayat memuat nama hewan, tanggal, dan Sedang Diproses setelah pengajuan |

Riwayat hanya menyimpan identitas hewan dan tanggal. Status lokal Sedang Diproses bersifat tetap, tanpa akses admin dan tanpa pengiriman ke shelter.

Persyaratan final yang masih perlu dipenuhi: integrasi Langflow asli dan workflow JSON, GitHub dan deployment Vercel, pengujian browser seluler/desktop serta bukti hasil tes, laporan, presentasi, video, dan bukti kontribusi. Tiga perubahan di atas didasarkan pada revisi website dan belum dikaitkan dengan dokumentasi feedback expo.
