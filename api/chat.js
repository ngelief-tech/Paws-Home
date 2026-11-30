/**
 * PawHome — Vercel Serverless Function
 * Endpoint : POST /api/chat
 *
 * Menerima pesan dari frontend, meneruskannya ke Langflow,
 * dan mengembalikan jawaban ke browser.
 *
 * API Key TIDAK pernah dikirim ke frontend.
 *
 * Environment variables (set di Vercel Dashboard):
 *   LANGFLOW_BASE_URL  — URL publik Langflow, tanpa trailing slash
 *                        (ngrok / Langflow Cloud / hosting lain)
 *   LANGFLOW_API_KEY   — API Key Langflow
 *   LANGFLOW_FLOW_ID   — Flow ID Langflow
 */

export default async function handler(req, res) {

  /* ── Atur header CORS untuk semua respons ── */
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  /* ── Handle preflight CORS sebelum pemeriksaan method ── */
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  /* ── Hanya terima POST setelah OPTIONS ditangani ── */
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  /* ── Baca env variables ── */
  const BASE_URL = process.env.LANGFLOW_BASE_URL;
  const API_KEY  = process.env.LANGFLOW_API_KEY;
  const FLOW_ID  = process.env.LANGFLOW_FLOW_ID;

  if (!BASE_URL || !API_KEY || !FLOW_ID) {
    console.error("[PawHome] Environment variables Langflow belum lengkap.");
    return res.status(500).json({
      error: "Konfigurasi server belum lengkap. Hubungi administrator.",
    });
  }

  /* ── Baca body request ── */
  const { message, session_id } = req.body || {};

  if (!message || typeof message !== "string" || message.trim() === "") {
    return res.status(400).json({ error: "Pesan tidak boleh kosong." });
  }

  /* ── Bangun URL endpoint Langflow ── */
  // Dokumentasi resmi: /api/v1/run/{FLOW_ID}?stream=false
  const langflowUrl =
    `${BASE_URL.replace(/\/$/, "")}/api/v1/run/${FLOW_ID}?stream=false`;

  /* ── Siapkan payload ── */
  const payload = {
    input_value: message.trim(),
    output_type: "chat",
    input_type:  "chat",
    tweaks:      {},
  };

  // Sertakan session_id jika ada (Langflow menggunakannya untuk memori percakapan)
  if (session_id && typeof session_id === "string" && session_id.length > 0) {
    payload.session_id = session_id;
  }

  /* ── Panggil Langflow ──
     Autentikasi menggunakan x-api-key sesuai dokumentasi resmi Langflow v1.5+
     Referensi: https://docs.langflow.org/1.10.0/concepts-publish
  */
  let langflowRes;
  try {
    langflowRes = await fetch(langflowUrl, {
      method:  "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key":    API_KEY,           // ← header resmi Langflow
      },
      body: JSON.stringify(payload),
    });
  } catch (networkErr) {
    console.error("[PawHome] Gagal terhubung ke Langflow:", networkErr.message);
    return res.status(502).json({
      error:
        "Asisten tidak dapat dihubungi saat ini. " +
        "Pastikan Langflow berjalan dan URL-nya dapat diakses.",
    });
  }

  /* ── Tangani error HTTP dari Langflow ── */
  if (!langflowRes.ok) {
    const errText = await langflowRes.text().catch(() => "(tidak ada body)");
    console.error(`[PawHome] Langflow HTTP ${langflowRes.status}:`, errText);

    // 401 → API Key salah atau kedaluwarsa
    if (langflowRes.status === 401) {
      return res.status(502).json({
        error: "Autentikasi ke Langflow gagal. Periksa LANGFLOW_API_KEY.",
      });
    }
    // 404 → Flow ID tidak ditemukan
    if (langflowRes.status === 404) {
      return res.status(502).json({
        error: "Flow tidak ditemukan. Periksa LANGFLOW_FLOW_ID.",
      });
    }

    return res.status(502).json({
      error: `Langflow merespons dengan status ${langflowRes.status}. Coba lagi.`,
    });
  }

  /* ── Parse JSON ── */
  let data;
  try {
    data = await langflowRes.json();
  } catch (parseErr) {
    console.error("[PawHome] Gagal parse respons Langflow:", parseErr.message);
    return res.status(502).json({
      error: "Respons dari Langflow tidak dapat dibaca.",
    });
  }

  /* ── Ekstrak teks jawaban ──
     Struktur respons non-streaming Langflow v1 (dikonfirmasi dari docs resmi):

     {
       "outputs": [
         {
           "inputs": { ... },
           "outputs": [
             {
               "results": {
                 "message": {
                   "text": "jawaban di sini",   ← PATH UTAMA
                   ...
                 }
               },
               "messages": [
                 { "message": "jawaban di sini", ... }  ← PATH ALTERNATIF
               ],
               "artifacts": {
                 "message": "jawaban di sini"           ← PATH FALLBACK
               }
             }
           ]
         }
       ]
     }

     Kode di bawah mencoba ketiga path secara berurutan.
     Jika semuanya kosong, log data mentah untuk debugging.
  */
  let reply = "";
  try {
    const inner = data?.outputs?.[0]?.outputs?.[0];

    reply =
      inner?.results?.message?.text          ||   // path utama
      inner?.messages?.[0]?.message          ||   // path alternatif
      inner?.artifacts?.message              ||   // path fallback
      "";
  } catch (extractErr) {
    console.error("[PawHome] Gagal ekstrak jawaban:", extractErr.message);
    reply = "";
  }

  /* ── Log data mentah jika jawaban kosong (memudahkan debug) ── */
  if (!reply) {
    console.error(
      "[PawHome] Jawaban kosong. Struktur respons Langflow:\n",
      JSON.stringify(data, null, 2).slice(0, 1000)   // batasi 1000 karakter
    );
    return res.status(502).json({
      error:
        "Asisten tidak memberikan jawaban. " +
        "Cek Vercel Function Logs untuk melihat struktur respons Langflow.",
    });
  }

  /* ── Kirim jawaban ke frontend ── */
  return res.status(200).json({ reply: reply.trim() });
}
