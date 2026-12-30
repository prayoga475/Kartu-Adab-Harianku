import { getOrCreateStudent, normalizeName } from "./db.js";

const SESSION_KEY = "kartu_adab_student_session";
const form = document.getElementById("studentLoginForm");
const nameInput = document.getElementById("studentName");
const classGroup = document.getElementById("classGroup");
const errorEl = document.getElementById("loginError");

if (classGroup) {
  classGroup.style.display = "none";
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorEl.textContent = "";

  const rawName = nameInput.value.trim();
  if (!rawName || normalizeName(rawName).length < 2) {
    errorEl.textContent = "Silakan isi namamu terlebih dahulu.";
    nameInput.focus();
    return;
  }

  try {
    const student = await getOrCreateStudent(rawName, "Umum");
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      id: student.id,
      name: student.name,
      class_name: student.class_name || "4"
    }));
    window.location.href = "siswa.html";
  } catch (err) {
    console.error("Login siswa gagal:", err);
    errorEl.textContent = err?.message || "Gagal masuk. Cek koneksi atau konfigurasi Supabase.";
  }
});