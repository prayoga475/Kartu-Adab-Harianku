import { getOrCreateStudent, normalizeName } from "./db.js";

const SESSION_KEY = "kartu_adab_student_session";
const form = document.getElementById("studentLoginForm");
const nameInput = document.getElementById("studentName");
const classInput = document.getElementById("studentClass");
const classGroup = document.getElementById("classGroup");
const errorEl = document.getElementById("loginError");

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
    const student = await getOrCreateStudent(rawName, classInput.value);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      id: student.id,
      name: student.name,
      class_name: student.class_name
    }));
    window.location.href = "siswa.html";
  } catch (err) {
    classGroup.style.display = "block";
    errorEl.textContent = "Gagal masuk. Coba sertakan kelas atau muat ulang halaman.";
  }
});
