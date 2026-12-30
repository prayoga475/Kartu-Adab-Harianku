import {
  getAdabItems,
  getTeacherOverview,
  resetTeacherData,
  saveTeacherNote,
  todayISO
} from "./db.js";

const TEACHER_UNLOCK_KEY = "kartu_adab_teacher_unlocked";
const demoPin = window.APP_CONFIG?.DEMO_TEACHER_PIN || "1234";

const authPanel = document.getElementById("teacherAuthPanel");
const dashboard = document.getElementById("teacherDashboard");
const pinForm = document.getElementById("teacherPinForm");
const pinError = document.getElementById("pinError");
const filterDateInput = document.getElementById("filterDate");
const searchInput = document.getElementById("searchStudent");
const tableBody = document.getElementById("studentTableBody");

const modal = document.getElementById("detailModal");
const modalTitle = document.getElementById("modalTitle");
const modalChecklist = document.getElementById("modalChecklist");
const teacherNoteInput = document.getElementById("teacherNoteInput");

const resetModal = document.getElementById("resetModal");
const openResetModalBtn = document.getElementById("openResetModalBtn");
const cancelResetBtn = document.getElementById("cancelResetBtn");
const confirmResetBtn = document.getElementById("confirmResetBtn");
const resetModeSelect = document.getElementById("resetModeSelect");
const resetConfirmInput = document.getElementById("resetConfirmInput");
const resetError = document.getElementById("resetError");

let currentRows = [];
let activeRow = null;
let allAdabItems = [];
let isResetting = false;

filterDateInput.value = todayISO();

function showDashboardIfUnlocked() {
  if (sessionStorage.getItem(TEACHER_UNLOCK_KEY) === "1") {
    authPanel.style.display = "none";
    dashboard.style.display = "block";
    loadOverview();
  }
}

pinForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (document.getElementById("teacherPin").value.trim() === demoPin) {
    sessionStorage.setItem(TEACHER_UNLOCK_KEY, "1");
    pinError.textContent = "";
    showDashboardIfUnlocked();
  } else {
    pinError.textContent = "PIN salah. Coba PIN demo: 1234";
  }
});

document.getElementById("lockTeacherBtn").addEventListener("click", () => {
  sessionStorage.removeItem(TEACHER_UNLOCK_KEY);
  dashboard.style.display = "none";
  authPanel.style.display = "block";
});

async function loadOverview() {
  const date = filterDateInput.value || todayISO();
  const query = searchInput.value.trim().toLowerCase();

  allAdabItems = await getAdabItems();
  const rows = await getTeacherOverview(date);
  currentRows = rows;

  const activeCount = rows.filter((r) => r.completedCount > 0).length;
  const avgScore = rows.length
    ? Math.round(rows.reduce((sum, r) => sum + r.score, 0) / rows.length)
    : 0;

  document.getElementById("kpiStudents").textContent = rows.length;
  document.getElementById("kpiActive").textContent = activeCount;
  document.getElementById("kpiAvg").textContent = `${avgScore}%`;

  const filtered = rows.filter((r) => r.student.name.toLowerCase().includes(query));
  tableBody.innerHTML = "";

  if (!filtered.length) {
    tableBody.innerHTML = `<tr><td colspan="6">Belum ada data siswa untuk filter ini.</td></tr>`;
    return;
  }

  filtered.forEach((row) => {
    const tr = document.createElement("tr");
    const statusText = row.completedCount === 0 ? "Belum mengisi" : `${row.score}%`;
    tr.innerHTML = `
      <td><strong>${row.student.name}</strong></td>
      <td>${row.student.class_name}</td>
      <td>${row.completedCount}/${row.totalItems}</td>
      <td><span class="status-pill">${statusText}</span></td>
      <td>${row.note || "-"}</td>
      <td><button class="btn-secondary" data-id="${row.student.id}">Detail</button></td>
    `;
    tr.querySelector("button").addEventListener("click", () => openModal(row));
    tableBody.appendChild(tr);
  });
}

function openModal(row) {
  activeRow = row;
  const completedSet = new Set(row.completedIds);
  modalTitle.textContent = `${row.student.name} (${row.student.class_name})`;
  modalChecklist.innerHTML = "";

  allAdabItems.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = `${completedSet.has(item.id) ? "✓" : "○"} ${item.title}`;
    modalChecklist.appendChild(li);
  });

  teacherNoteInput.value = row.note || "";
  modal.classList.add("open");
}

document.getElementById("closeModalBtn").addEventListener("click", () => {
  modal.classList.remove("open");
});

document.getElementById("saveNoteBtn").addEventListener("click", async () => {
  if (!activeRow) return;
  const date = filterDateInput.value || todayISO();
  await saveTeacherNote(activeRow.student.id, date, teacherNoteInput.value);
  modal.classList.remove("open");
  loadOverview();
});

function closeResetModal() {
  resetModal.classList.remove("open");
  resetConfirmInput.value = "";
  resetError.textContent = "";
}

openResetModalBtn.addEventListener("click", () => {
  resetConfirmInput.value = "";
  resetError.textContent = "";
  resetModeSelect.value = "logs_and_notes";
  resetModal.classList.add("open");
  resetConfirmInput.focus();
});

cancelResetBtn.addEventListener("click", closeResetModal);

confirmResetBtn.addEventListener("click", async () => {
  if (isResetting) return;

  if (resetConfirmInput.value.trim().toUpperCase() !== "RESET") {
    resetError.textContent = "Ketik RESET untuk mengonfirmasi penghapusan data.";
    return;
  }

  const includeStudents = resetModeSelect.value === "all";
  isResetting = true;
  confirmResetBtn.disabled = true;
  cancelResetBtn.disabled = true;
  confirmResetBtn.textContent = "Menghapus...";
  resetError.textContent = "";

  try {
    await resetTeacherData({ includeStudents });
    closeResetModal();
    await loadOverview();
    alert(
      includeStudents
        ? "Semua data siswa, progres, dan catatan guru berhasil direset."
        : "Progres checklist dan catatan guru berhasil direset. Daftar siswa tetap tersimpan."
    );
  } catch (err) {
    console.error("Gagal mereset data:", err);
    resetError.textContent =
      "Gagal mereset data. Periksa izin DELETE/RLS di Supabase lalu coba lagi.";
  } finally {
    isResetting = false;
    confirmResetBtn.disabled = false;
    cancelResetBtn.disabled = false;
    confirmResetBtn.textContent = "Hapus Data Sekarang";
  }
});

document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const date = filterDateInput.value || todayISO();
  const header = ["Tanggal", "Nama", "Kelas", "Selesai", "Total", "Skor(%)", "Catatan Guru"];
  const lines = [header.join(",")];

  currentRows.forEach((r) => {
    const cols = [
      date,
      `"${r.student.name.replaceAll('"', '""')}"`,
      `"${r.student.class_name.replaceAll('"', '""')}"`,
      r.completedCount,
      r.totalItems,
      r.score,
      `"${(r.note || "").replaceAll('"', '""')}"`
    ];
    lines.push(cols.join(","));
  });

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rekap-adab-${date}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

filterDateInput.addEventListener("change", loadOverview);
searchInput.addEventListener("input", loadOverview);

showDashboardIfUnlocked();