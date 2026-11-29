const animalGrid = document.getElementById("animalGrid");
const searchInput = document.getElementById("searchInput");
const resultCount = document.getElementById("resultCount");
const emptyState = document.getElementById("emptyState");
const detailModal = document.getElementById("detailModal");
const adoptionModal = document.getElementById("adoptionModal");
let animals = [];
let activeFilter = "Semua";
let modalTrigger = null;
const historyKey = "pawshome_adoption_history";
const viewHistory = document.getElementById("viewHistory");

function renderHistory() {
  const list = document.getElementById("adoptionHistory");
  try {
    const entries = JSON.parse(localStorage.getItem(historyKey) || "[]");
    list.innerHTML = entries.length ? entries.slice().reverse().map(entry => `
      <li class="history-row">
        <div><strong>${escapeHTML(entry.name)} · ${escapeHTML(entry.type)}</strong>
        <time datetime="${escapeHTML(entry.date)}">${escapeHTML(new Date(entry.date).toLocaleDateString("id-ID"))}</time></div>
        <span>Sedang Diproses</span>
      </li>`).join("") : "<li>Belum ada pengajuan.</li>";
  } catch {
    list.textContent = "Riwayat tidak dapat dibaca dari browser.";
  }
}

async function loadAnimals() {
  try {
    const response = await fetch("./data/animals.json");
    if (!response.ok) throw new Error("Data hewan tidak dapat dimuat.");
    animals = await response.json();
    renderAnimals();
  } catch (error) {
    animalGrid.innerHTML = '<div class="loading-card">Katalog belum dapat dimuat. Jalankan website melalui local server dan coba muat ulang.</div>';
    resultCount.textContent = "Katalog tidak tersedia";
    console.error(error);
  }
}

function renderAnimals() {
  const keyword = searchInput.value.trim().toLowerCase();
  const filtered = animals.filter(animal => {
    const matchesType = activeFilter === "Semua" || animal.type === activeFilter;
    const matchesSearch = [animal.name, animal.breed, animal.personality, animal.type]
      .join(" ").toLowerCase().includes(keyword);
    return matchesType && matchesSearch && animal.status === "Tersedia";
  });

  resultCount.textContent = `${filtered.length} hewan tersedia`;
  emptyState.classList.toggle("hidden", filtered.length !== 0);
  animalGrid.innerHTML = filtered.map(animal => `
    <article class="animal-card">
      <div class="animal-image">
        <img src="${escapeHTML(animal.image)}" alt="Foto ${escapeHTML(animal.name)}" loading="lazy">
        <span class="animal-tag">${escapeHTML(animal.type)}</span>
      </div>
      <div class="animal-card-body">
        <div class="animal-title-row"><h3>${escapeHTML(animal.name)}</h3><span class="animal-age">${escapeHTML(animal.age)}</span></div>
        <p class="animal-description">${escapeHTML(animal.personality)}</p>
        <div class="animal-meta"><span>${escapeHTML(animal.gender)}</span><span>${escapeHTML(animal.size)}</span><span>${escapeHTML(animal.breed)}</span></div>
        <div class="card-actions">
          <button class="detail-button" data-detail="${escapeHTML(animal.id)}">Lihat Detail</button>
          <button class="adopt-button" data-adopt="${escapeHTML(animal.id)}">Ajukan Adopsi</button>
        </div>
      </div>
    </article>`).join("");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  }[char]));
}

function openDetail(id) {
  const animal = animals.find(item => item.id === id);
  if (!animal) return;
  document.getElementById("detailContent").innerHTML = `
    <div class="detail-layout">
      <img src="${escapeHTML(animal.image)}" alt="Foto ${escapeHTML(animal.name)}">
      <div><span class="eyebrow">${escapeHTML(animal.type)} · ${escapeHTML(animal.status)}</span>
      <h2 id="detailName">${escapeHTML(animal.name)}</h2><p>${escapeHTML(animal.description)}</p>
      <div class="detail-facts"><span>${escapeHTML(animal.breed)}</span><span>${escapeHTML(animal.age)}</span><span>${escapeHTML(animal.gender)}</span><span>${escapeHTML(animal.size)}</span></div>
      <p><strong>Karakter:</strong> ${escapeHTML(animal.personality)}</p>
      <button class="button" data-adopt="${escapeHTML(animal.id)}">Ajukan Adopsi →</button></div>
    </div>`;
  modalTrigger = document.activeElement;
  detailModal.classList.remove("hidden");
  detailModal.querySelector("[data-close-modal]").focus();
  document.body.style.overflow = "hidden";
}

function openAdoption(id) {
  const animal = animals.find(item => item.id === id);
  if (!animal) return;
  document.getElementById("selectedAnimalId").value = animal.id;
  document.getElementById("adoptionTitle").innerHTML = `Pengajuan adopsi <em>${escapeHTML(animal.name)}.</em>`;
  document.getElementById("formMessage").textContent = "";
  document.getElementById("formMessage").className = "form-message";
  if (detailModal.classList.contains("hidden")) modalTrigger = document.activeElement;
  viewHistory.classList.add("hidden");
  adoptionModal.classList.remove("hidden");
  detailModal.classList.add("hidden");
  adoptionModal.querySelector("input[name=fullName]").focus();
  document.body.style.overflow = "hidden";
}

function closeModals() {
  detailModal.classList.add("hidden");
  adoptionModal.classList.add("hidden");
  document.body.style.overflow = "";
  modalTrigger?.focus();
  modalTrigger = null;
}

document.addEventListener("click", event => {
  const detailButton = event.target.closest("[data-detail]");
  const adoptButton = event.target.closest("[data-adopt]");
  if (detailButton) openDetail(detailButton.dataset.detail);
  if (adoptButton) openAdoption(adoptButton.dataset.adopt);
  if (event.target.matches("[data-close-modal]") ||
      event.target.classList.contains("modal-backdrop")) closeModals();
});

document.addEventListener("keydown", event => {
  const modal = [detailModal, adoptionModal].find(item => !item.classList.contains("hidden"));
  if (!modal) return;
  if (event.key === "Escape") closeModals();
  if (event.key !== "Tab") return;
  const targets = [...modal.querySelectorAll("button, input:not([type=hidden]), select, textarea, a[href]")]
    .filter(item => item.getClientRects().length && !item.disabled);
  const first = targets[0];
  const last = targets.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first?.focus();
  }
});
searchInput.addEventListener("input", renderAnimals);
document.querySelectorAll(".filter-button").forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll(".filter-button").forEach(item => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    renderAnimals();
  });
});

document.getElementById("adoptionForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.getElementById("formMessage");
  if (!form.checkValidity()) {
    form.reportValidity();
    message.textContent = "Periksa kembali jawaban yang wajib diisi.";
    message.className = "form-message error";
    return;
  }
  const animal = animals.find(item => item.id === new FormData(form).get("animalId"));
  if (!animal) {
    message.textContent = "Pilih profil hewan untuk melanjutkan.";
    message.className = "form-message error";
    return;
  }
  try {
    const entries = JSON.parse(localStorage.getItem(historyKey) || "[]");
    if (entries.some(entry => entry.id === animal.id)) {
      message.textContent = "Pengajuan hewan ini sudah tercatat di browser.";
    } else {
      entries.push({ id: animal.id, name: animal.name, type: animal.type, date: new Date().toISOString() });
      localStorage.setItem(historyKey, JSON.stringify(entries));
      message.textContent = "Pengajuan tersimpan. Cek statusnya di Riwayat Adopsi.";
    }
    message.className = "form-message success";
    viewHistory.classList.remove("hidden");
    renderHistory();
  } catch {
    message.textContent = "Pengajuan gagal disimpan. Periksa izin penyimpanan browser.";
    message.className = "form-message error";
  }
});

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
menuToggle.addEventListener("click", () => {
  const opened = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(opened));
});
navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  navLinks.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));

viewHistory.addEventListener("click", () => {
  closeModals();
  document.getElementById("riwayat-title").focus({ preventScroll: true });
});

renderHistory();
loadAnimals();
