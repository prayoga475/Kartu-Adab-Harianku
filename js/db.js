const STORAGE_KEY = "kartu_adab_db_v1";

export const DEFAULT_ADAB_ITEMS = [
  // KARTU 01: Adab kepada Guru (5 perilaku)
  { id: "g1", category: "Adab kepada Guru", title: "Mengucapkan salam", points: 1 },
  { id: "g2", category: "Adab kepada Guru", title: "Menggunakan bahasa yang baik", points: 1 },
  { id: "g3", category: "Adab kepada Guru", title: "Mengucapkan terima kasih", points: 1 },
  { id: "g4", category: "Adab kepada Guru", title: "Meminta izin", points: 1 },
  { id: "g5", category: "Adab kepada Guru", title: "Meminta maaf", points: 1 },

  // KARTU 02: Adab kepada Teman Sebaya (5 perilaku)
  { id: "t1", category: "Adab kepada Teman Sebaya", title: "Menghargai teman", points: 1 },
  { id: "t2", category: "Adab kepada Teman Sebaya", title: "Tidak berbicara kotor", points: 1 },
  { id: "t3", category: "Adab kepada Teman Sebaya", title: "Mendengarkan orang lain", points: 1 },
  { id: "t4", category: "Adab kepada Teman Sebaya", title: "Tidak mengejek atau mencemooh teman", points: 1 },
  { id: "t5", category: "Adab kepada Teman Sebaya", title: "Tidak memotong pembicaraan", points: 1 },

  // KARTU 03: Adab di Lingkungan Sekolah (4 perilaku)
  { id: "s1", category: "Adab di Lingkungan Sekolah", title: "Menunjukkan perilaku tertib", points: 1 },
  { id: "s2", category: "Adab di Lingkungan Sekolah", title: "Menjaga sikap dalam pergaulan", points: 1 },
  { id: "s3", category: "Adab di Lingkungan Sekolah", title: "Menjaga kebersihan kelas", points: 1 },
  { id: "s4", category: "Adab di Lingkungan Sekolah", title: "Menjaga kebersihan halaman sekolah", points: 1 }
];

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function normalizeName(name) {
  return String(name || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function readLocalDB() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.adabItems) || parsed.adabItems.length !== DEFAULT_ADAB_ITEMS.length) {
      parsed.adabItems = DEFAULT_ADAB_ITEMS;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  }

  const initial = {
    students: [],
    adabItems: DEFAULT_ADAB_ITEMS,
    dailyLogs: {},
    teacherNotes: {}
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function writeLocalDB(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export async function getOrCreateStudent(name, className = "") {
  const cleanName = String(name || "").trim().replace(/\s+/g, " ");
  const normalized = normalizeName(cleanName);
  const db = readLocalDB();

  let student = db.students.find(
    (s) => s.normalized_name === normalized && (!className || s.class_name === className)
  );

  if (!student) {
    student = {
      id: "stu_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
      name: cleanName,
      normalized_name: normalized,
      class_name: className.trim() || "Umum",
      created_at: new Date().toISOString()
    };
    db.students.push(student);
    writeLocalDB(db);
  }
  return student;
}

export async function getAdabItems() {
  return readLocalDB().adabItems;
}

export async function getDailyLog(studentId, date = todayISO()) {
  const db = readLocalDB();
  return db.dailyLogs[`${studentId}__${date}`] || {
    student_id: studentId,
    log_date: date,
    completed_ids: [],
    score: 0,
    updated_at: null
  };
}

export async function upsertDailyLog(studentId, date, completedIds, totalItems = DEFAULT_ADAB_ITEMS.length) {
  const db = readLocalDB();
  const uniqueIds = [...new Set(completedIds)];
  const score = totalItems ? Math.round((uniqueIds.length / totalItems) * 100) : 0;
  const record = {
    student_id: studentId,
    log_date: date,
    completed_ids: uniqueIds,
    score,
    updated_at: new Date().toISOString()
  };
  db.dailyLogs[`${studentId}__${date}`] = record;
  writeLocalDB(db);
  return record;
}

export async function getTeacherNote(studentId, date = todayISO()) {
  return readLocalDB().teacherNotes[`${studentId}__${date}`] || "";
}

export async function saveTeacherNote(studentId, date, note) {
  const db = readLocalDB();
  db.teacherNotes[`${studentId}__${date}`] = note.trim();
  writeLocalDB(db);
}

export async function getTeacherOverview(date = todayISO()) {
  const db = readLocalDB();
  const totalItems = db.adabItems.length || DEFAULT_ADAB_ITEMS.length;
  return db.students.map((student) => {
    const log = db.dailyLogs[`${student.id}__${date}`] || { completed_ids: [], score: 0 };
    const uniqueIds = [...new Set(log.completed_ids || [])];
    const score = totalItems ? Math.round((uniqueIds.length / totalItems) * 100) : 0;
    const note = db.teacherNotes[`${student.id}__${date}`] || "";
    return {
      student,
      completedIds: uniqueIds,
      completedCount: uniqueIds.length,
      totalItems,
      score,
      note
    };
  });
}
