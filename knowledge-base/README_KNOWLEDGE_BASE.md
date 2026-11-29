# Knowledge Base — PawHome AI Chatbot

Folder ini berisi seluruh dokumen Knowledge Base untuk
integrasi Asisten PawHome dengan Langflow dan Google Gemini.

---

## Struktur Folder

```
knowledge-base/
├── README_KNOWLEDGE_BASE.md        ← Dokumen ini
├── data_hewan_pawhome.json         ← Data hewan aktual (12 ekor)
├── faq_pawhome.txt                 ← 18 FAQ berbasis website
├── panduan_adopsi.txt              ← Alur adopsi website
├── persyaratan_adopter.txt         ← Persyaratan dari formulir asli
└── panduan_perawatan_hewan.txt     ← Edukasi umum perawatan hewan
```

---

## Fungsi dan Sumber Setiap Dokumen

### `data_hewan_pawhome.json`
Salinan persis seluruh data hewan dari `data/animals.json`,
ditambah metadata sinkronisasi.

Digunakan AI untuk:
- Menyebut nama hewan yang akurat
- Memberikan rekomendasi berdasarkan ras, karakter, usia
- Menjawab pertanyaan tentang hewan yang tersedia

**Sumber:** `data/animals.json`
**Tipe:** Data faktual. Jangan mengarang data di file ini.

---

### `faq_pawhome.txt`
18 pertanyaan dan jawaban yang paling relevan seputar
PawHome, katalog hewan, proses adopsi, dan teknis website.

Digunakan AI untuk menjawab pertanyaan umum pengunjung
dengan informasi yang akurat dan konsisten.

**Sumber:** `index.html`, `script.js`, `data/animals.json`,
`README.md`
**Tipe:** Data faktual website.

---

### `panduan_adopsi.txt`
Penjelasan lengkap alur adopsi: cara mencari hewan, melihat
detail, membuka formulir, mengisi setiap pertanyaan,
mengirim pengajuan, dan melihat riwayat.

**Sumber:** `index.html`, `script.js`, `README.md`
**Tipe:** Data faktual website.

---

### `persyaratan_adopter.txt`
Semua pertanyaan dari formulir pengajuan adopsi dikelompokkan
menjadi 7 kategori. Hanya memuat pertanyaan yang ada di
formulir — tidak ada tambahan.

**Sumber:** Formulir adopsi di `index.html`
**Tipe:** Data faktual website.

---

### `panduan_perawatan_hewan.txt`
Informasi edukasi umum tentang perawatan anjing dan kucing:
makanan, kebersihan, tempat tinggal, olahraga, kesehatan,
vaksinasi, dan adaptasi di lingkungan baru.

Beberapa poin dikaitkan langsung dengan nama hewan di
PawHome agar lebih relevan.

**Sumber:** Pengetahuan umum perawatan hewan.
**Tipe:** Edukasi umum. BUKAN kebijakan resmi PawHome.
Tandai sebagai "informasi umum" saat AI menyampaikannya.

---

## Cara Memperbarui Data

### Jika `data/animals.json` berubah

1. Buka `data_hewan_pawhome.json`.
2. Perbarui array `"hewan"` agar cocok dengan
   `data/animals.json` terbaru.
3. Update `"terakhir_disinkronkan"` di bagian `"_metadata"`.
4. Update `"jumlah_total"`, `"jumlah_anjing"`,
   `"jumlah_kucing"` sesuai data terbaru.
5. Update daftar hewan di `faq_pawhome.txt` bagian T02.
6. Upload ulang file yang berubah ke Langflow.

> Jangan mengarang data hewan. Salin persis dari
> `animals.json`.

### Jika formulir adopsi di `index.html` berubah

1. Buka `persyaratan_adopter.txt`.
2. Sesuaikan dengan pertanyaan baru di formulir.
3. Jangan tambahkan persyaratan yang tidak ada di formulir.

### Jika alur atau konten website berubah

1. Periksa perubahan di `index.html` dan `script.js`.
2. Perbarui `panduan_adopsi.txt` dan `faq_pawhome.txt`
   sesuai kondisi terbaru.

---

## Checklist Sinkronisasi Data Hewan

Lakukan setiap kali `animals.json` diperbarui:

- [ ] Semua hewan di `animals.json` ada di
      `data_hewan_pawhome.json`
- [ ] Tidak ada hewan di Knowledge Base yang tidak ada
      di `animals.json`
- [ ] Status hewan sudah diperbarui
- [ ] `"terakhir_disinkronkan"` sudah diperbarui
- [ ] Jumlah di metadata (`jumlah_total`, `jumlah_anjing`,
      `jumlah_kucing`) sudah sesuai
- [ ] Daftar hewan di `faq_pawhome.txt` (T02) sudah
      diperbarui

---

## Dokumen untuk Langflow

| Prioritas | File | Cara Penggunaan di Langflow |
|---|---|---|
| ✅ Wajib | `data_hewan_pawhome.json` | Upload ke Vector Store / Knowledge Base |
| ✅ Wajib | `faq_pawhome.txt` | Upload ke Vector Store / Knowledge Base |
| ✅ Wajib | `panduan_adopsi.txt` | Upload ke Vector Store / Knowledge Base |
| ✅ Wajib | `persyaratan_adopter.txt` | Upload ke Vector Store / Knowledge Base |
| ⬜ Opsional | `panduan_perawatan_hewan.txt` | Upload jika ingin AI menjawab pertanyaan perawatan |

**Catatan:** System prompt untuk Asisten PawHome dibuat
terpisah saat proses konfigurasi Langflow. File ini belum
termasuk dalam folder Knowledge Base.

---

## Validasi Terakhir

| Pemeriksaan | Status |
|---|---|
| 12 hewan disalin persis dari `animals.json` | ✅ |
| 6 anjing + 6 kucing | ✅ |
| Format JSON valid | ✅ |
| Tidak ada nama hewan yang dikarang | ✅ |
| FAQ berdasarkan fitur website nyata | ✅ |
| Persyaratan adopter dari formulir `index.html` | ✅ |
| Tidak ada biaya atau kebijakan yang dikarang | ✅ |
| Edukasi umum dipisah dari data faktual website | ✅ |
| Semua file tersimpan di `knowledge-base/` | ✅ |
| File website (`index.html`, `animals.json`, dll.) tidak diubah | ✅ |

Tanggal validasi: 2026-11-29
