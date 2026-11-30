# PawsHome

PawsHome adalah website satu halaman untuk mencari anjing dan kucing, melihat profil hewan, mengisi formulir adopsi, dan melihat riwayat pengajuan. Chatbot membantu pengguna menemukan hewan di katalog dan bertanya tentang proses adopsi.

## Menjalankan Website

Buka folder PawsHome di VS Code, klik kanan `index.html`, lalu pilih **Open with Live Server**.

Katalog, profil hewan, dan kartu hewan di chatbot memakai data dari `data/animals.json`. Untuk mengganti foto atau informasi profil, edit file tersebut.

Untuk menguji jawaban chatbot yang dikirim ke Langflow, buka website dari link Vercel yang sudah dikonfigurasi dengan `LANGFLOW_BASE_URL`, `LANGFLOW_FLOW_ID`, dan `LANGFLOW_API_KEY`. Jika Langflow berjalan di laptop melalui ngrok, pastikan keduanya tetap aktif selama pengujian.

## Alur Pengajuan Adopsi

Buka katalog, pilih hewan, lalu isi formulir pengajuan. Setelah data divalidasi, pengajuan muncul di Riwayat Adopsi dengan status **Sedang Diproses**. Riwayat menyimpan identitas hewan dan tanggal pengajuan di browser. Pengajuan ini belum dikirim ke shelter.

## Perbaikan Website

| Bagian | Sebelum | Sesudah |
|---|---|---|
| Data katalog | Katalog dan kartu chatbot memakai daftar hewan terpisah. | Keduanya mengambil profil dan foto hewan dari `data/animals.json`. |
| Akses keyboard | Dialog belum mengatur perpindahan fokus. | Fokus masuk ke dialog saat dibuka. Tab berpindah di dalam dialog dan Esc menutupnya. |
| Alur pengajuan | Formulir berhenti pada konfirmasi. | Pengguna bisa membuka riwayat untuk melihat nama hewan, tanggal, dan status awal. |

