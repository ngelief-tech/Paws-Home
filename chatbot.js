/* ============================================================
   PawHome Chatbot — UI v2
   - Koneksi Langflow via /api/chat TIDAK DIUBAH
   - Tambahan: Markdown renderer, animal cards, minimize,
     quick suggestions, format respons AI
   ============================================================ */

(function () {
  "use strict";

  /* ── Backend endpoint — tidak diubah ── */
  var API_ENDPOINT = "/api/chat";

  /* ── Session ID unik per kunjungan ── */
  var SESSION_ID = "pawh-" + Math.random().toString(36).slice(2, 11);

  /* ── State ── */
  var isFetching  = false;
  var isMinimized = false;

  /* ============================================================
     KATALOG HEWAN — sumber tunggal: data/animals.json
     ============================================================ */
  var ANIMAL_CATALOG = [];
  var CATALOG_URL = "./data/animals.json";
  var catalogReady = fetch(CATALOG_URL, { cache: "no-cache" })
    .then(function (res) {
      if (!res.ok) throw new Error("Katalog tidak dapat dimuat");
      return res.json();
    })
    .then(function (items) {
      if (Array.isArray(items)) ANIMAL_CATALOG = items;
      return ANIMAL_CATALOG;
    })
    .catch(function (err) {
      console.warn("[PawHome Chatbot] Katalog hewan gagal dimuat:", err);
      return ANIMAL_CATALOG;
    });

  /* ============================================================
     MARKDOWN RENDERER — ringan, tanpa library eksternal
     Sanitasi dasar: hanya tag yang aman yang diizinkan
     ============================================================ */
  function renderMarkdown(text) {
    if (!text) return "";

    var source = String(text)
      .replace(/\\([*_`#\[\]()])/g, "$1")
      .replace(/\r\n?/g, "\n");

    // Hapus penanda bold yang tidak berpasangan pada baris yang sama,
    // agar karakter ** tidak pernah tampil mentah di chat.
    source = source.split("\n").map(function(line) {
      var pairs = line.match(/\*\*/g) || [];
      if (pairs.length % 2 !== 0) line = line.replace(/\*\*/g, "");
      return line;
    }).join("\n");

    var fieldNames = "Ras|Usia|Umur|Gender|Jenis Kelamin|Ukuran|Kepribadian|Deskripsi|Status|Lokasi|Warna|Berat";
    var fieldLine = new RegExp("^\\s*(?:(?:\\d+[.)])\\s*)?(?:[-*•]\\s*)?(?:\\*\\*)?(" + fieldNames + ")(?:\\*\\*)?\\s*:\\s*(.*)$", "i");
    var lines = source.split("\n");
    var fieldCount = lines.filter(function(line) { return fieldLine.test(line); }).length;

    // Format profil hewan: nomor hanya untuk nama hewan; atribut menjadi bullet.
    if (fieldCount >= 2) {
      var profileNumber = 0;
      lines = lines.map(function(line, index) {
        var field = line.match(fieldLine);
        if (field) return "- **" + field[1] + ":** " + field[2].replace(/^\*+\s*/, "").replace(/\s*\*+$/, "");

        var numbered = line.match(/^\s*\d+[.)]\s*(\S.+?)\s*$/);
        if (numbered) {
          var candidate = numbered[1].replace(/^\*\*(.*?)\*\*$/, "$1").replace(/\*+/g, "").trim();
          var hasFollowingFields = false;
          for (var j = index + 1; j < Math.min(lines.length, index + 10); j++) {
            if (fieldLine.test(lines[j])) { hasFollowingFields = true; break; }
            if (/^\s*\d+[.)]\s*\S/.test(lines[j])) break;
          }
          if (hasFollowingFields && candidate.indexOf(":") === -1) {
            profileNumber += 1;
            return "### " + profileNumber + ". " + candidate;
          }
        }
        return line;
      });
      source = lines.join("\n");
    }

    // Bersihkan sisa markdown tebal yang malformed, tanpa menghapus bold valid.
    source = source.replace(/\*\*(?=\s)/g, "").replace(/(?<=\s)\*\*(?=\s|$)/g, "");

    var escaped = source
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    var blocks = escaped.split(/\n{2,}/).map(function(block) {
      var rawLines = block.split("\n").map(function(line) { return line.trim(); }).filter(Boolean);
      if (!rawLines.length) return "";

      var htmlLines = rawLines.map(function(line) {
        line = line
          .replace(/`([^`]+)`/g, "<code>$1</code>")
          .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
          .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
          .replace(/__([^_]+)__/g, "<strong>$1</strong>")
          .replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
        var heading = line.match(/^(#{1,3})\s+(.+)$/);
        if (heading) {
          var level = heading[1].length;
          return "<h" + level + ">" + heading[2] + "</h" + level + ">";
        }
        return line;
      });

      var isList = htmlLines.every(function(line) {
        return /^<h[1-3]>/.test(line) || /^([-*•] |\d+[.)]\s*)/.test(line);
      });
      if (isList) {
        var listLines = htmlLines.filter(function(line) { return !/^<h[1-3]>/.test(line); });
        var ordered = listLines.length && /^\d+[.)]\s*/.test(listLines[0]);
        var tag = ordered ? "ol" : "ul";
        var listHtml = "<" + tag + ">" + listLines.map(function(line) {
          return "<li>" + line.replace(/^([-*•] |\d+[.)]\s*)/, "") + "</li>";
        }).join("") + "</" + tag + ">";
        return htmlLines.filter(function(line) { return /^<h[1-3]>/.test(line); }).join("") + listHtml;
      }

      return htmlLines.map(function(line) {
        if (/^<h[1-3]>/.test(line)) return line;
        if (/^([-*•] |\d+[.)]\s*)/.test(line)) return "<p class=\"cb-md-list-line\">• " + line.replace(/^([-*•] |\d+[.)]\s*)/, "") + "</p>";
        return "<p>" + line + "</p>";
      }).join("");
    });
    return blocks.join("")
      // Jaga agar penanda Markdown rusak tidak pernah terlihat oleh pengguna.
      .replace(/\*{1,2}(Ras|Usia|Umur|Gender|Jenis Kelamin|Ukuran|Kepribadian|Deskripsi|Status|Lokasi|Warna|Berat):/gi, "<strong>$1:</strong>")
      .replace(/\*\*/g, "");
  }

  /* ============================================================
     ANIMAL CARD DETECTOR
     Deteksi apakah pertanyaan atau respons berkaitan dengan
     penampilan daftar hewan.
     ============================================================ */
  var TRIGGER_ANJING = [
    /daftar\s+anjing/i, /anjing\s+apa/i, /anjing\s+yang\s+tersedia/i,
    /tampilkan\s+anjing/i, /lihat\s+anjing/i, /show.*dog/i,
    /anjing.*bisa.*adopsi/i, /ada\s+anjing/i, /semua\s+anjing/i
  ];
  var TRIGGER_KUCING = [
    /daftar\s+kucing/i, /kucing\s+apa/i, /kucing\s+yang\s+tersedia/i,
    /tampilkan\s+kucing/i, /lihat\s+kucing/i, /show.*cat/i,
    /kucing.*bisa.*adopsi/i, /ada\s+kucing/i, /semua\s+kucing/i
  ];

  function detectAnimalRequest(text) {
    var lower = String(text).toLowerCase();
    var asksToShow = /(daftar|list|tersedia|adopsi|lihat|tampilkan|foto|gambar|show|rekomendasi|pilihan|ada|apa saja|jenis)/i.test(lower);
    if (!asksToShow) return null;

    var found = ANIMAL_CATALOG.find(function (animal) {
      return animal.name && new RegExp("\\b" + animal.name.toLowerCase() + "\\b", "i").test(lower);
    });
    if (found) return [found];

    var asksForDogs = /\b(anjing|dog|dogs)\b/i.test(lower);
    var asksForCats = /\b(kucing|cat|cats)\b/i.test(lower);
    var asksForAll = /\b(semua|seluruh|seluruhnya)\b/i.test(lower) && /\b(hewan|peliharaan|animal|animals)\b/i.test(lower);

    // Jika pengguna menyebut anjing saja, JANGAN masukkan kucing.
    if (asksForDogs && !asksForCats) {
      return ANIMAL_CATALOG.filter(function(a) { return a.type === "Anjing" && a.status === "Tersedia"; });
    }
    if (asksForCats && !asksForDogs) {
      return ANIMAL_CATALOG.filter(function(a) { return a.type === "Kucing" && a.status === "Tersedia"; });
    }
    if ((asksForDogs && asksForCats) || asksForAll || (/\b(daftar|tampilkan|gambar|foto)\b/i.test(lower) && /\b(hewan|peliharaan|animal|animals)\b/i.test(lower))) {
      return ANIMAL_CATALOG.filter(function(a) { return a.status === "Tersedia"; });
    }
    return null;
  }

  /* ============================================================
     BUILD ANIMAL CARDS HTML
     ============================================================ */
  function buildAnimalCards(animals) {
    if (!animals || animals.length === 0) return "";

    var cards = animals.map(function(a) {
      var typeEmoji = a.type === "Anjing" ? "🐶" : "🐱";
      return [
        '<div class="cb-animal-card">',
          '<div class="cb-animal-img-wrap">',
            '<img src="' + escapeAttr(a.image) + '" alt="Foto ' + escapeAttr(a.name) + '"',
                 ' loading="lazy" onerror="this.src=\'data:image/svg+xml,%3Csvg xmlns=\\\'http://www.w3.org/2000/svg\\\' viewBox=\\\'0 0 100 100\\\'%3E%3Crect fill=\\\'%23f4e5d7\\\' width=\\\'100\\\' height=\\\'100\\\'/%3E%3Ctext x=\\\'50\\\' y=\\\'60\\\' text-anchor=\\\'middle\\\' font-size=\\\'40\\\'>🐾%3C/text%3E%3C/svg%3E\'">',
            '<span class="cb-animal-badge">' + typeEmoji + ' ' + escapeHTML(a.type) + '</span>',
          '</div>',
          '<div class="cb-animal-body">',
            '<div class="cb-animal-name">' + escapeHTML(a.name) + '</div>',
            '<div class="cb-animal-meta">',
              '<span>' + escapeHTML(a.breed) + '</span>',
              '<span>' + escapeHTML(a.age) + '</span>',
              '<span>' + escapeHTML(a.gender) + '</span>',
              '<span>' + escapeHTML(a.size) + '</span>',
            '</div>',
            '<div class="cb-animal-personality">' + escapeHTML(a.personality) + '</div>',
            '<button class="cb-animal-btn" data-id="' + escapeAttr(a.id) + '" type="button">',
              'Lihat Detail',
            '</button>',
          '</div>',
        '</div>'
      ].join("");
    });

    var wrapper = '<div class="cb-animal-cards';
    if (animals.length === 1) wrapper += ' cb-animal-cards--single';
    wrapper += '">' + cards.join("") + '</div>';
    return wrapper;
  }

  /* ============================================================
     RENDER HTML CHATBOT
     ============================================================ */
  function renderChatbot() {
    var container = document.createElement("div");
    container.id  = "cbContainer";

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
            '<svg class="cb-icon-msg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">',
              '<path d="M21 15C21 15.5304 20.7893 16.0391 20.4142 16.4142C20.0391 16.7893 19.5304 17 19 17H7L3 21V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H19C19.5304 3 20.0391 3.21071 20.4142 3.58579C20.7893 3.96086 21 4.46957 21 5V15Z" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
            "</svg>",
            '<span class="cb-icon-paw" aria-hidden="true">\uD83D\uDC3E</span>',
          "</span>",
          '<span class="chatbot-fab-label" aria-hidden="true">Chat PawHome</span>',
        "</button>",
      "</div>",

      /* ── Panel ── */
      '<div class="cb-panel" id="cbPanel" role="dialog"',
          ' aria-modal="false" aria-label="PawHome Assistant"',
          ' aria-hidden="true">',

        /* Header */
        '<div class="cb-panel-header" id="cbPanelHeader">',
          '<div class="cb-panel-avatar" aria-hidden="true">',
            '<span class="cb-header-paw">\uD83D\uDC3E</span>',
          '</div>',
          '<div class="cb-panel-info">',
            '<div class="cb-panel-name">PawHome Assistant</div>',
            '<div class="cb-panel-sub">',
              '<span class="cb-online-dot" aria-hidden="true"></span>',
              "Asisten Virtual Adopsi Hewan",
            "</div>",
          "</div>",
          '<div class="cb-header-actions">',
            '<button class="cb-header-btn" id="cbMinimize" type="button"',
                    ' aria-label="Perkecil chat" title="Perkecil">',
              '<svg viewBox="0 0 24 24" fill="none" width="14" height="14">',
                '<path d="M5 12h14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>',
              '</svg>',
            '</button>',
            '<button class="cb-header-btn" id="cbClose" type="button"',
                    ' aria-label="Tutup chat" title="Tutup">',
              '<svg viewBox="0 0 24 24" fill="none" width="14" height="14">',
                '<path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>',
              '</svg>',
            '</button>',
          '</div>',
        "</div>",

        /* Area percakapan */
        '<div class="cb-messages" id="cbMessages" aria-live="polite" aria-atomic="false"></div>',

        /* Quick suggestions */
        '<div class="cb-quick-wrap" id="cbQuickWrap" aria-label="Saran pertanyaan">',
          '<button class="cb-quick-btn" data-q="Daftar anjing yang tersedia" type="button">\uD83D\uDC36 Daftar Anjing</button>',
          '<button class="cb-quick-btn" data-q="Daftar kucing yang tersedia" type="button">\uD83D\uDC31 Daftar Kucing</button>',
          '<button class="cb-quick-btn" data-q="Apa saja persyaratan adopsi?" type="button">\uD83D\uDCCB Persyaratan Adopsi</button>',
          '<button class="cb-quick-btn" data-q="Bagaimana cara mengadopsi?" type="button">\u2764\uFE0F Cara Mengadopsi</button>',
        "</div>",

        /* Input */
        '<div class="cb-input-area">',
          '<textarea class="cb-input" id="cbInput"',
                    ' placeholder="Tulis pertanyaan kamu..."',
                    ' aria-label="Tulis pertanyaan" rows="1"></textarea>',
          '<button class="cb-send-btn" id="cbSend" type="button" aria-label="Kirim pesan">',
            '<span aria-hidden="true"></span>',
          '</button>',
        '</div>',

      '</div>', /* cb-panel */
    ].join("");

    document.body.appendChild(container);
  }

  /* ============================================================
     PESAN
     ============================================================ */

  function addMessage(text, role, isHTML) {
    var messages = document.getElementById("cbMessages");
    var el;

    if (role === "bot") {
      el = document.createElement("div");
      el.className = "cb-row-bot";
      var content = isHTML ? text : renderMarkdown(text);
      el.innerHTML =
        '<div class="cb-avatar-bot" aria-hidden="true">\uD83D\uDC3E</div>' +
        '<div class="cb-bubble-bot cb-md">' + content + "</div>";
    } else {
      el = document.createElement("div");
      el.className = "cb-bubble-user";
      el.textContent = text;
    }

    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
    return el;
  }

  function addAnimalCards(animals) {
    var messages = document.getElementById("cbMessages");
    var el = document.createElement("div");
    el.className = "cb-cards-wrap";
    el.innerHTML  = buildAnimalCards(animals);
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;

    /* Pasang event listener tombol Lihat Detail */
    el.querySelectorAll(".cb-animal-btn").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var id = btn.dataset.id;
        openAnimalDetail(id);
      });
    });
  }

  function addLoading() {
    var messages = document.getElementById("cbMessages");
    var row = document.createElement("div");
    row.className = "cb-row-bot cb-loading-row";
    row.id = "cbLoadingRow";
    row.innerHTML =
      '<div class="cb-avatar-bot" aria-hidden="true">\uD83D\uDC3E</div>' +
      '<div class="cb-bubble-bot cb-loading-wrap"><div class="cb-loading"><span></span><span></span><span></span></div>' +
      '<div class="cb-loading-status" id="cbLoadingStatus">PawHome sedang menyiapkan jawaban...</div></div>';
    messages.appendChild(row);
    messages.scrollTop = messages.scrollHeight;
    window.clearTimeout(window.__pawLoadingHint1);
    window.clearTimeout(window.__pawLoadingHint2);
    window.__pawLoadingHint1 = window.setTimeout(function () {
      var status = document.getElementById("cbLoadingStatus");
      if (status) status.textContent = "Sedang mencari informasi yang paling sesuai...";
    }, 7000);
    window.__pawLoadingHint2 = window.setTimeout(function () {
      var status = document.getElementById("cbLoadingStatus");
      if (status) status.textContent = "Masih diproses. Mohon tunggu sebentar.";
    }, 18000);
  }

  function removeLoading() {
    window.clearTimeout(window.__pawLoadingHint1);
    window.clearTimeout(window.__pawLoadingHint2);
    var row = document.getElementById("cbLoadingRow");
    if (row) row.parentNode.removeChild(row);
  }

  function showWelcome() {
    var messages = document.getElementById("cbMessages");
    if (messages.dataset.welcomed) return;
    messages.dataset.welcomed = "1";
    addMessage(
      "Halo! \uD83D\uDC3E<br><br>" +
      "Selamat datang di <strong>PawHome</strong>!<br><br>" +
      "Aku <strong>PawHome Assistant</strong>, siap membantu kamu " +
      "menemukan teman berbulu untuk diadopsi.<br><br>" +
      "Ada yang bisa aku bantu hari ini?",
      "bot",
      true
    );
  }

  /* Buka modal detail hewan yang sudah ada di website */
  function openAnimalDetail(animalId) {
    /* Coba trigger tombol "Lihat Detail" yang ada di katalog website */
    var catalogBtn = document.querySelector('[data-detail="' + animalId + '"]');
    if (catalogBtn) {
      catalogBtn.click();
      closePanel();
      return;
    }
    /* Fallback: scroll ke katalog */
    var adoptSection = document.getElementById("adopt");
    if (adoptSection) {
      adoptSection.scrollIntoView({ behavior: "smooth" });
      closePanel();
    }
  }

  /* ============================================================
     KIRIM PESAN — kontrak API /api/chat TIDAK DIUBAH
     ============================================================ */
  function sendMessage(text) {
    text = text.trim();
    if (!text || isFetching) return;

    isFetching = true;
    setSendState(true);
    hideQuickQuestions();
    expandPanel();

    addMessage(text, "user");
    clearInput();
    addLoading();

    // Permintaan katalog dijawab langsung dari animals.json.
    // Tidak memanggil Gemini agar daftar anjing tidak tercampur kucing
    // dan tidak menampilkan paragraf pembuka yang tidak diminta.
    catalogReady.then(function () {
      var requestedAnimals = detectAnimalRequest(text);
      if (requestedAnimals !== null) {
        removeLoading();
        if (requestedAnimals.length) {
          addAnimalCards(requestedAnimals);
        } else {
          addMessage("Saat ini belum ada hewan yang tersedia dalam kategori tersebut.", "bot", false);
        }
        return;
      }

      return fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, session_id: SESSION_ID }),
      }).then(function(res) {
        return res.json().then(function(data) {
          return { status: res.status, data: data };
        });
      }).then(function(result) {
        removeLoading();
        if (result.status === 200 && result.data.reply) {
          addMessage(result.data.reply, "bot", false);
        } else {
          var errMsg = result.data.error || "Maaf, terjadi kesalahan. Coba ulangi pertanyaanmu. 🐾";
          addMessage(errMsg, "bot", false);
        }
      });
    }).catch(function() {
      removeLoading();
      addMessage("Koneksi ke asisten gagal. Periksa koneksi internet kamu dan coba lagi. 🐾", "bot", false);
    }).finally(function() {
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

  function escapeAttr(str) {
    return String(str).replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  /* ============================================================
     BUKA / TUTUP / MINIMIZE PANEL
     ============================================================ */

  function openPanel() {
    var fab   = document.getElementById("cbFab");
    var panel = document.getElementById("cbPanel");
    isMinimized = false;
    panel.classList.remove("cb-panel--minimized");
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
    isMinimized = false;
    panel.classList.remove("cb-panel--open", "cb-panel--minimized");
    panel.setAttribute("aria-hidden", "true");
    fab.classList.remove("cb-fab--active");
    fab.setAttribute("aria-expanded", "false");
    fab.focus();
  }

  function minimizePanel() {
    var panel = document.getElementById("cbPanel");
    isMinimized = !isMinimized;
    panel.classList.toggle("cb-panel--minimized", isMinimized);
  }

  function expandPanel() {
    if (!isMinimized) return;
    var panel = document.getElementById("cbPanel");
    isMinimized = false;
    panel.classList.remove("cb-panel--minimized");
  }

  function togglePanel() {
    var panel = document.getElementById("cbPanel");
    if (panel.classList.contains("cb-panel--open")) {
      closePanel();
    } else {
      openPanel();
    }
  }

  /* Klik header expand jika sedang minimize */
  function onHeaderClick(e) {
    if (e.target.closest("#cbMinimize") || e.target.closest("#cbClose")) return;
    if (isMinimized) minimizePanel();
  }

  /* ============================================================
     INISIALISASI
     ============================================================ */
  function init() {
    renderChatbot();

    document.getElementById("cbFab")
      .addEventListener("click", togglePanel);

    document.getElementById("cbClose")
      .addEventListener("click", closePanel);

    document.getElementById("cbMinimize")
      .addEventListener("click", minimizePanel);

    document.getElementById("cbPanelHeader")
      .addEventListener("click", onHeaderClick);

    document.getElementById("cbSend").addEventListener("click", function() {
      sendMessage(document.getElementById("cbInput").value);
    });

    document.getElementById("cbInput").addEventListener("keydown", function(e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage(this.value);
      }
    });

    document.getElementById("cbInput").addEventListener("input", function() {
      autoResize(this);
    });

    document.getElementById("cbQuickWrap")
      .addEventListener("click", function(e) {
        var btn = e.target.closest(".cb-quick-btn");
        if (btn && btn.dataset.q) sendMessage(btn.dataset.q);
      });

    document.addEventListener("keydown", function(e) {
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
