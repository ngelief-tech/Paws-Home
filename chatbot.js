/* ============================================================
   PawHome — Chatbot UI + Integrasi Langflow
   Frontend memanggil /api/chat (Vercel serverless).
   API Key TIDAK pernah ada di file ini.
   ============================================================ */

(function () {
  "use strict";

  /* ── Endpoint backend (relatif, berjalan di domain yang sama) ── */
  var API_ENDPOINT = "/api/chat";

  /* ── Session ID unik per kunjungan (untuk riwayat di Langflow) ── */
  var SESSION_ID = "pawh-" + Math.random().toString(36).slice(2, 11);

  /* ── State ── */
  var isFetching = false;

  /* ============================================================
     RENDER HTML
     ============================================================ */
  function renderChatbot() {
    var container = document.createElement("div");
    container.id = "cbContainer";
    container.innerHTML = [
      /* ── FAB ── */
      '<div class="chatbot-fab-wrap" id="cbFabWrap">',
        '<div class="chatbot-tooltip" role="tooltip" id="cbTooltip">',
          "Chat dengan Asisten PawHome",
        "</div>",
        '<button class="chatbot-fab" id="cbFab" type="button"',
          ' aria-label="Chat dengan Asisten PawHome"',
          ' aria-expanded="false" aria-controls="cbPanel"',
          ' aria-describedby="cbTooltip">',
          '<span class="chatbot-fab-icon" aria-hidden="true">',
            '<svg class="cb-icon-msg" viewBox="0 0 24 24" fill="none"',
                ' xmlns="http://www.w3.org/2000/svg">',
              '<path d="M21 15C21 15.5304 20.7893 16.0391 20.4142',
                      ' 16.4142C20.0391 16.7893 19.5304 17 19 17H7L3',
                      ' 21V5C3 4.46957 3.21071 3.96086 3.58579',
                      ' 3.58579C3.96086 3.21071 4.46957 3 5 3H19',
                      " C19.5304 3 20.0391 3.21071 20.4142 3.58579",
                      " C20.7893 3.96086 21 4.46957 21 5V15Z\"",
                   ' stroke="white" stroke-width="2"',
                   ' stroke-linecap="round" stroke-linejoin="round"/>',
            "</svg>",
            '<span class="cb-icon-paw" aria-hidden="true">\uD83D\uDC3E</span>',
          "</span>",
          '<span class="chatbot-fab-label" aria-hidden="true">Chat PawHome</span>',
        "</button>",
      "</div>",

      /* ── Panel ── */
      '<div class="cb-panel" id="cbPanel" role="dialog"',
          ' aria-modal="false" aria-label="Asisten PawHome"',
          ' aria-hidden="true">',

        /* Header */
        '<div class="cb-panel-header">',
          '<div class="cb-panel-avatar" aria-hidden="true">\uD83D\uDC3E</div>',
          '<div class="cb-panel-info">',
            '<div class="cb-panel-name">Asisten PawHome</div>',
            '<div class="cb-panel-sub">',
              '<span class="cb-online-dot" aria-hidden="true"></span>',
              "Online &middot; Siap membantu",
            "</div>",
          "</div>",
          '<button class="cb-panel-close" id="cbClose" type="button"',
                  ' aria-label="Tutup chat" title="Tutup">&times;</button>',
        "</div>",

        /* Area pesan */
        '<div class="cb-messages" id="cbMessages" aria-live="polite" aria-atomic="false"></div>',

        /* Quick questions */
        '<div class="cb-quick-wrap" id="cbQuickWrap" aria-label="Pertanyaan cepat">',
          '<button class="cb-quick-btn" data-q="Anjing apa saja yang tersedia?" type="button">\uD83D\uDC36 Lihat anjing</button>',
          '<button class="cb-quick-btn" data-q="Kucing apa saja yang tersedia?" type="button">\uD83D\uDC31 Lihat kucing</button>',
          '<button class="cb-quick-btn" data-q="Bagaimana cara mengadopsi?" type="button">\u2764\uFE0F Cara adopsi</button>',
          '<button class="cb-quick-btn" data-q="Apa saja persyaratan adopsi?" type="button">\uD83C\uDFE1 Persyaratan</button>',
          '<button class="cb-quick-btn" data-q="Bantu saya memilih hewan yang cocok." type="button">\uD83D\uDC3E Pilihkan hewan</button>',
        "</div>",

        /* Input area */
        '<div class="cb-input-area">',
          '<textarea class="cb-input" id="cbInput"',
                    ' placeholder="Tulis pesan kamu di sini\u2026"',
                    ' aria-label="Tulis pesan" rows="1"></textarea>',
          '<button class="cb-send-btn" id="cbSend" type="button" aria-label="Kirim pesan">',
            '<span aria-hidden="true"></span>',
          "</button>",
        "</div>",

      "</div>", /* cb-panel */
    ].join("");

    document.body.appendChild(container);
  }

  /* ============================================================
     PESAN
     ============================================================ */

  /* Tambahkan bubble pesan */
  function addMessage(text, role, isHTML) {
    var messages = document.getElementById("cbMessages");
    var el;

    if (role === "bot") {
      el = document.createElement("div");
      el.className = "cb-row-bot";
      el.innerHTML =
        '<div class="cb-avatar-bot" aria-hidden="true">\uD83D\uDC3E</div>' +
        '<div class="cb-bubble-bot">' +
          (isHTML ? text : escapeHTML(text)) +
        "</div>";
    } else {
      el = document.createElement("div");
      el.className = "cb-bubble-user";
      el.textContent = text;
    }

    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
    return el;
  }

  /* Tambahkan indikator loading (tiga titik) */
  function addLoading() {
    var messages = document.getElementById("cbMessages");
    var row = document.createElement("div");
    row.className = "cb-row-bot cb-loading-row";
    row.id = "cbLoadingRow";
    row.innerHTML =
      '<div class="cb-avatar-bot" aria-hidden="true">\uD83D\uDC3E</div>' +
      '<div class="cb-bubble-bot cb-loading">' +
        '<span></span><span></span><span></span>' +
      "</div>";
    messages.appendChild(row);
    messages.scrollTop = messages.scrollHeight;
  }

  /* Hapus indikator loading */
  function removeLoading() {
    var row = document.getElementById("cbLoadingRow");
    if (row) row.parentNode.removeChild(row);
  }

  /* Pesan sambutan saat panel pertama dibuka */
  function showWelcome() {
    var messages = document.getElementById("cbMessages");
    if (messages.dataset.welcomed) return;
    messages.dataset.welcomed = "1";
    addMessage(
      "Halo! \uD83D\uDC3E<br><br>" +
      "Selamat datang di <strong>PawHome</strong>! " +
      "Aku Asisten PawHome siap membantu kamu menemukan " +
      "teman berbulu untuk diadopsi.<br><br>" +
      "Ada yang bisa aku bantu hari ini?",
      "bot",
      true
    );
  }

  /* ============================================================
     KIRIM PESAN KE BACKEND
     ============================================================ */
  function sendMessage(text) {
    text = text.trim();
    if (!text || isFetching) return;

    isFetching = true;
    setSendState(true);
    hideQuickQuestions();

    addMessage(text, "user");
    clearInput();
    addLoading();

    fetch(API_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, session_id: SESSION_ID }),
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { status: res.status, data: data };
        });
      })
      .then(function (result) {
        removeLoading();
        if (result.status === 200 && result.data.reply) {
          addMessage(result.data.reply, "bot");
        } else {
          var errMsg =
            result.data.error ||
            "Maaf, terjadi kesalahan. Coba ulangi pertanyaanmu. \uD83D\uDC3E";
          addMessage(errMsg, "bot");
        }
      })
      .catch(function () {
        removeLoading();
        addMessage(
          "Koneksi ke asisten gagal. Periksa koneksi internet kamu dan coba lagi. \uD83D\uDC3E",
          "bot"
        );
      })
      .finally(function () {
        isFetching = false;
        setSendState(false);
      });
  }

  /* ============================================================
     UI HELPERS
     ============================================================ */

  function setSendState(loading) {
    var btn   = document.getElementById("cbSend");
    var input = document.getElementById("cbInput");
    if (!btn || !input) return;
    btn.disabled   = loading;
    input.disabled = loading;
    btn.classList.toggle("cb-send-btn--loading", loading);
  }

  function clearInput() {
    var input = document.getElementById("cbInput");
    if (!input) return;
    input.value = "";
    input.style.height = "auto";
  }

  function autoResize(textarea) {
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 90) + "px";
  }

  function hideQuickQuestions() {
    var wrap = document.getElementById("cbQuickWrap");
    if (wrap) wrap.style.display = "none";
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /* ============================================================
     BUKA / TUTUP PANEL
     ============================================================ */
  function openPanel() {
    var fab   = document.getElementById("cbFab");
    var panel = document.getElementById("cbPanel");
    panel.classList.add("cb-panel--open");
    panel.setAttribute("aria-hidden", "false");
    fab.classList.add("cb-fab--active");
    fab.setAttribute("aria-expanded", "true");
    showWelcome();
    document.getElementById("cbClose").focus();
  }

  function closePanel() {
    var fab   = document.getElementById("cbFab");
    var panel = document.getElementById("cbPanel");
    panel.classList.remove("cb-panel--open");
    panel.setAttribute("aria-hidden", "true");
    fab.classList.remove("cb-fab--active");
    fab.setAttribute("aria-expanded", "false");
    fab.focus();
  }

  function togglePanel() {
    var panel = document.getElementById("cbPanel");
    panel.classList.contains("cb-panel--open") ? closePanel() : openPanel();
  }

  /* ============================================================
     INISIALISASI
     ============================================================ */
  function init() {
    renderChatbot();

    /* FAB */
    document.getElementById("cbFab")
      .addEventListener("click", togglePanel);

    /* Tombol close */
    document.getElementById("cbClose")
      .addEventListener("click", closePanel);

    /* Tombol kirim */
    document.getElementById("cbSend").addEventListener("click", function () {
      sendMessage(document.getElementById("cbInput").value);
    });

    /* Enter kirim, Shift+Enter newline */
    document.getElementById("cbInput").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage(this.value);
      }
    });

    /* Auto-resize textarea */
    document.getElementById("cbInput").addEventListener("input", function () {
      autoResize(this);
    });

    /* Quick questions */
    document.getElementById("cbQuickWrap")
      .addEventListener("click", function (e) {
        var btn = e.target.closest(".cb-quick-btn");
        if (btn && btn.dataset.q) sendMessage(btn.dataset.q);
      });

    /* Escape menutup panel */
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        var panel = document.getElementById("cbPanel");
        if (panel && panel.classList.contains("cb-panel--open")) closePanel();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
