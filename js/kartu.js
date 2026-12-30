import {
  getDailyLog,
  getTeacherNote,
  todayISO,
  upsertDailyLog
} from "./db.js";

const SESSION_KEY = "kartu_adab_student_session";
const rawSession = sessionStorage.getItem(SESSION_KEY);

if (!rawSession) {
  window.location.replace("./index.html");
}

function normalizeStudentClass(className) {
  const raw = String(className || "").trim();
  if (!raw || raw.toLowerCase() === "umum") return "4";
  return raw;
}

const student = rawSession ? JSON.parse(rawSession) : null;
if (student) {
  student.class_name = normalizeStudentClass(student.class_name);
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(student));
}

const date = todayISO();

const CARD_MODULES = [
  {
    key: "guru",
    tabLabel: "Guru",
    code: "KARTU 01",
    title: "Adab kepada Guru",
    subtitle: "Sentuh satu perilaku untuk melihat contoh nyata dan ilustrasinya.",
    description: "Berbicara sopan dan menghormati guru saat belajar di sekolah.",
    cta: "Buka kartu guru →",
    theme: "theme-guru",
    image: "./bg-guru.png",
    imageAlt: "Ilustrasi guru mengajar di kelas",
    objectPosition: "center 15%",
    emoji: "👩‍🏫",
    items: [
      { id: "g1", num: "01", title: "Mengucapkan salam", image: "./salam.jpeg", illustration: "👋😊", example: "Ucapkan \"Assalamu'alaikum\" atau \"Selamat pagi, Bu/Pak\" saat bertemu guru." },
      { id: "g2", num: "02", title: "Menggunakan bahasa yang baik", image: "./berbicara-baik-guru.jpeg", illustration: "💬✨", example: "Gunakan kata tolong, permisi, dan nada suara yang lembut saat berbicara." },
      { id: "g3", num: "03", title: "Mengucapkan terima kasih", image: "./terimakasih-guru.jpeg", illustration: "🙏💛", example: "Ucapkan terima kasih setelah guru membantu atau mengoreksi tugasmu." },
      { id: "g4", num: "04", title: "Meminta izin", image: "./meninta-izin-dikelas.jpeg", illustration: "✋🏫", example: "Angkat tangan dan minta izin sebelum keluar kelas atau bertanya." },
      { id: "g5", num: "05", title: "Meminta maaf", image: "./maaf-guru.jpeg", illustration: "🤍📖", example: "Sampaikan maaf dengan jujur jika terlambat atau salah mengerjakan tugas." }
    ]
  },
  {
    key: "teman",
    tabLabel: "Teman Sebaya",
    code: "KARTU 02",
    title: "Adab kepada Teman Sebaya",
    subtitle: "Sentuh satu perilaku untuk melihat contoh nyata dan ilustrasinya.",
    description: "Berteman dengan ramah agar semua merasa nyaman dan dihargai.",
    cta: "Buka kartu teman →",
    theme: "theme-teman",
    image: "./siswa.jpeg",
    imageAlt: "Ilustrasi siswa berjabat tangan dan rukun",
    objectPosition: "center 25%",
    emoji: "🤝",
    items: [
      { id: "t1", num: "01", title: "Menghargai teman", image: "./menghargai.jpeg", illustration: "🤝😊", example: "Menghargai pendapat, pilihan, dan perbedaan teman di kelas." },
      { id: "t2", num: "02", title: "Tidak berbicara kotor", image: "./berbicara-kotor.jpeg", illustration: "🗣️🌱", example: "Menjaga ucapan tetap sopan dan tidak memakai kata kasar." },
      { id: "t3", num: "03", title: "Mendengarkan orang lain", image: "./mendengarkan.jpeg", illustration: "👂💛", example: "Menatap dan menyimak saat teman sedang bercerita." },
      { id: "t4", num: "04", title: "Tidak mengejek atau mencemooh teman", image: "./ejek.jpeg", illustration: "🤍✨", example: "Tidak memberi julukan buruk atau menertawakan kekurangan teman." },
      { id: "t5", num: "05", title: "Tidak memotong pembicaraan", image: "./potong.jpeg", illustration: "✋💬", example: "Menunggu giliran sampai teman selesai bicara sebelum menanggapi." }
    ]
  },
  {
    key: "sekolah",
    tabLabel: "Lingkungan Sekolah",
    code: "KARTU 03",
    title: "Adab di Lingkungan Sekolah",
    subtitle: "Sentuh satu perilaku untuk melihat contoh nyata dan ilustrasinya.",
    description: "Menjaga ketertiban, sikap, dan kebersihan sekolah bersama-sama.",
    cta: "Buka kartu sekolah →",
    theme: "theme-sekolah",
    image: "./sekolah.jpg",
    imageAlt: "Ilustrasi lingkungan dan kebersihan sekolah",
    objectPosition: "center 85%",
    emoji: "🏫",
    items: [
      { id: "s1", num: "01", title: "Menunjukkan perilaku tertib", image: "./tertib.jpeg", illustration: "🚶‍♂️📋", example: "Mengantre sesuai giliran dan mengikuti aturan saat kegiatan sekolah." },
      { id: "s2", num: "02", title: "Menjaga sikap dalam pergaulan", image: "./ramah.jpeg", illustration: "🤝✨", example: "Bersikap ramah dan saling menghormati dengan warga sekolah." },
      { id: "s3", num: "03", title: "Menjaga kebersihan kelas", image: "./kelas.jpeg", illustration: "🧹📚", example: "Membuang sampah pada tempatnya, merapikan meja/kursi, dan menghapus papan tulis." },
      { id: "s4", num: "04", title: "Menjaga kebersihan halaman sekolah", image: "./tanaman.jpeg", illustration: "🌳🗑️", example: "Tidak membuang bungkus jajanan di taman serta merawat tanaman sekolah." },
      { id: "s5", num: "05", title: "Membuang Sampah Pada Tempatnya", image: "./sampah.jpeg", illustration: "🌳🗑️", example: "Membuang Sampah Pada Tempatnya." }
    ]
  }
];

const ALL_ITEMS = CARD_MODULES.flatMap((m) => m.items);

const greetingEl = document.getElementById("greeting");
const dateLabelEl = document.getElementById("dateLabel");
const teacherNoteBoxEl = document.getElementById("teacherNoteBox");

const hubViewEl = document.getElementById("hubView");
const cardsGridEl = document.getElementById("cardsGrid");

const detailViewEl = document.getElementById("detailView");
const detailTitleEl = document.getElementById("detailTitle");
const detailSubtitleEl = document.getElementById("detailSubtitle");
const detailProgressMetaEl = document.getElementById("detailProgressMeta");
const categoryTabsEl = document.getElementById("categoryTabs");
const accordionGridEl = document.getElementById("accordionGrid");

let completedSet = new Set();
let activeKey = null;
let openAccordionIds = new Set();
let isSaving = false;

if (student) {
  greetingEl.textContent = `Halo, ${student.name}! 👋`;
  dateLabelEl.textContent = `Kelas: ${student.class_name} • Tanggal: ${date}`;
}

function renderCardsHub() {
  cardsGridEl.innerHTML = "";

  CARD_MODULES.forEach((mod) => {
    const doneCount = mod.items.filter((item) => completedSet.has(item.id)).length;
    const card = document.createElement("article");
    card.className = "adab-card";
    card.innerHTML = `
      <div class="adab-card-media ${mod.theme}">
        <img
          src="${mod.image}"
          alt="${mod.imageAlt}"
          loading="lazy"
          class="adab-card-img"
          style="--img-pos: ${mod.objectPosition || "center"};"
        />
        <span class="card-progress-badge">${doneCount}/${mod.items.length} selesai</span>
      </div>
      <div class="adab-card-body">
        <span class="card-kicker">${mod.code} • ${mod.items.length} PERILAKU</span>
        <h3>${mod.title}</h3>
        <p>${mod.description}</p>
        <button type="button" class="btn-card-open">${mod.cta}</button>
      </div>
    `;

    const imgEl = card.querySelector(".adab-card-img");
    imgEl.addEventListener("error", () => {
      const fallback = document.createElement("span");
      fallback.className = "adab-card-emoji-fallback";
      fallback.textContent = mod.emoji || "✨";
      imgEl.replaceWith(fallback);
    }, { once: true });

    card.querySelector(".btn-card-open").addEventListener("click", () => openCategoryDetail(mod.key));
    cardsGridEl.appendChild(card);
  });
}

function renderCategoryTabs(activeMod) {
  categoryTabsEl.innerHTML = "";

  CARD_MODULES.forEach((mod) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "tab";
    btn.setAttribute("aria-selected", String(mod.key === activeMod.key));
    btn.className = `tab-pill ${mod.key === activeMod.key ? "is-active" : ""}`;
    btn.textContent = mod.tabLabel;
    btn.addEventListener("click", () => openCategoryDetail(mod.key));
    categoryTabsEl.appendChild(btn);
  });
}

function updateDetailProgress(mod) {
  const doneCount = mod.items.filter((item) => completedSet.has(item.id)).length;
  const totalPct = Math.round((completedSet.size / ALL_ITEMS.length) * 100);
  detailProgressMetaEl.textContent =
    `Progres ${mod.tabLabel}: ${doneCount}/${mod.items.length} hari ini (Total: ${totalPct}%)`;
}

function renderAccordion(mod) {
  updateDetailProgress(mod);
  accordionGridEl.innerHTML = "";

  mod.items.forEach((item) => {
    const isChecked = completedSet.has(item.id);
    const isOpen = openAccordionIds.has(item.id);

    const card = document.createElement("article");
    card.className = `accordion-card ${isChecked ? "is-done" : ""} ${isOpen ? "is-open" : ""}`;

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "accordion-trigger";
    trigger.setAttribute("aria-expanded", String(isOpen));
    trigger.innerHTML = `
      <span class="accordion-left">
        <span class="accordion-num">${item.num}</span>
        <span class="accordion-title">${item.title}</span>
      </span>
      <span class="accordion-chevron" aria-hidden="true">⌄</span>
    `;

    trigger.addEventListener("click", () => {
      if (openAccordionIds.has(item.id)) openAccordionIds.delete(item.id);
      else openAccordionIds.add(item.id);
      renderAccordion(mod);
    });

    const body = document.createElement("div");
    body.className = "accordion-body";

    const illustration = document.createElement("div");
    illustration.className = "accordion-illustration";
    const imgSrc = item.image || item.img;
    if (imgSrc) {
      const img = document.createElement("img");
      img.src = imgSrc;
      img.alt = `Ilustrasi ${item.title}`;
      img.loading = "lazy";
      img.className = "accordion-img";
      img.addEventListener("error", () => {
        illustration.textContent = item.illustration || "✨";
      }, { once: true });
      illustration.appendChild(img);
    } else {
      illustration.textContent = item.illustration || "✨";
    }

    const example = document.createElement("p");
    example.className = "accordion-example";
    example.textContent = item.example;

    const checkLabel = document.createElement("label");
    checkLabel.className = "practice-check";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = isChecked;
    checkbox.addEventListener("change", async () => {
      if (!student || isSaving) return;

      const prevChecked = !checkbox.checked;
      if (checkbox.checked) completedSet.add(item.id);
      else completedSet.delete(item.id);

      card.classList.toggle("is-done", checkbox.checked);
      updateDetailProgress(mod);
      renderCardsHub();

      isSaving = true;
      checkbox.disabled = true;
      try {
        await upsertDailyLog(student.id, date, [...completedSet], ALL_ITEMS.length);
      } catch (err) {
        console.error("Gagal menyimpan progres:", err);
        if (prevChecked) completedSet.add(item.id);
        else completedSet.delete(item.id);
        checkbox.checked = prevChecked;
        card.classList.toggle("is-done", prevChecked);
        updateDetailProgress(mod);
        renderCardsHub();
        alert("Gagal menyimpan ke database. Periksa koneksi internet lalu coba lagi.");
      } finally {
        checkbox.disabled = false;
        isSaving = false;
      }
    });

    const checkText = document.createElement("span");
    checkText.textContent = "Sudah kupraktikkan hari ini";

    checkLabel.append(checkbox, checkText);
    body.append(illustration, example, checkLabel);
    card.append(trigger, body);
    accordionGridEl.appendChild(card);
  });
}

function openCategoryDetail(key) {
  const mod = CARD_MODULES.find((m) => m.key === key) || CARD_MODULES[0];
  activeKey = mod.key;

  hubViewEl.hidden = true;
  detailViewEl.hidden = false;

  detailTitleEl.textContent = mod.title;
  detailSubtitleEl.textContent = mod.subtitle;

  renderCategoryTabs(mod);
  renderAccordion(mod);
}

function showCardsHub() {
  activeKey = null;
  detailViewEl.hidden = true;
  hubViewEl.hidden = false;
  renderCardsHub();
}

document.getElementById("backToCardsBtn").addEventListener("click", showCardsHub);

function exitToMenu() {
  sessionStorage.removeItem(SESSION_KEY);
  window.location.href = "./index.html";
}

document.getElementById("logoutBtn").addEventListener("click", exitToMenu);
document.getElementById("brandHomeLink").addEventListener("click", (e) => {
  e.preventDefault();
  exitToMenu();
});

async function init() {
  if (!student) return;

  try {
    const [log, note] = await Promise.all([
      getDailyLog(student.id, date),
      getTeacherNote(student.id, date)
    ]);

    completedSet = new Set(log.completed_ids || []);

    if (note) {
      teacherNoteBoxEl.textContent = `Catatan Guru: "${note}"`;
      teacherNoteBoxEl.hidden = false;
    }
  } catch (err) {
    console.error("Gagal memuat histori:", err);
  }

  renderCardsHub();
  if (activeKey) openCategoryDetail(activeKey);
}

init();