import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const FALLBACK_URL = "https://sjpesleyetmqohfbfvqf.supabase.co";
const FALLBACK_KEY = "sb_publishable_aw0TyJr1WV6rzuNxJOxmzA_5HqYupbt";

const appConfig = window.APP_CONFIG || {};
const cleanUrl = String(appConfig.SUPABASE_URL || FALLBACK_URL)
  .replace(/\/rest\/v1\/?$/, "")
  .replace(/\/+$/, "");
const supabaseKey = String(appConfig.SUPABASE_ANON_KEY || FALLBACK_KEY).trim();

const supabase = createClient(cleanUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  },
  global: {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`
    }
  }
});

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

function normalizeClassName(className) {
  const raw = String(className || "").trim();
  if (!raw || raw.toLowerCase() === "umum") return "4";
  return raw;
}

export async function getOrCreateStudent(name, className = "4") {
  const cleanName = String(name || "").trim().replace(/\s+/g, " ");
  const normalized = normalizeName(cleanName);
  const cleanClass = normalizeClassName(className);

  const { data: existing, error: findErr } = await supabase
    .from("students")
    .select("*")
    .eq("normalized_name", normalized)
    .maybeSingle();

  if (findErr) throw findErr;

  if (existing) {
    const patch = {
      last_login_at: new Date().toISOString(),
      class_name: cleanClass
    };

    const { data: updated, error: updErr } = await supabase
      .from("students")
      .update(patch)
      .eq("id", existing.id)
      .select()
      .single();

    if (updErr) throw updErr;
    return updated;
  }

  const newStudent = {
    id: "stu_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
    name: cleanName,
    normalized_name: normalized,
    class_name: cleanClass,
    created_at: new Date().toISOString(),
    last_login_at: new Date().toISOString()
  };

  const { data: inserted, error: insErr } = await supabase
    .from("students")
    .insert(newStudent)
    .select()
    .single();

  if (insErr) throw insErr;
  return inserted;
}

export async function getAdabItems() {
  return DEFAULT_ADAB_ITEMS;
}

export async function getDailyLog(studentId, date = todayISO()) {
  const { data, error } = await supabase
    .from("daily_logs")
    .select("*")
    .eq("student_id", studentId)
    .eq("log_date", date)
    .maybeSingle();

  if (error) throw error;

  return data || {
    student_id: studentId,
    log_date: date,
    completed_ids: [],
    score: 0,
    updated_at: null
  };
}

export async function upsertDailyLog(studentId, date, completedIds, totalItems = DEFAULT_ADAB_ITEMS.length) {
  const uniqueIds = [...new Set(completedIds || [])];
  const score = totalItems ? Math.round((uniqueIds.length / totalItems) * 100) : 0;

  const record = {
    student_id: studentId,
    log_date: date,
    completed_ids: uniqueIds,
    score,
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from("daily_logs")
    .upsert(record, { onConflict: "student_id,log_date" })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getTeacherNote(studentId, date = todayISO()) {
  const { data, error } = await supabase
    .from("teacher_notes")
    .select("note")
    .eq("student_id", studentId)
    .eq("note_date", date)
    .maybeSingle();

  if (error) throw error;
  return data?.note || "";
}

export async function saveTeacherNote(studentId, date, note) {
  const payload = {
    student_id: studentId,
    note_date: date,
    note: String(note || "").trim(),
    updated_at: new Date().toISOString()
  };

  const { error } = await supabase
    .from("teacher_notes")
    .upsert(payload, { onConflict: "student_id,note_date" });

  if (error) throw error;
}

export async function resetTeacherData({ includeStudents = false, beforeDate = null } = {}) {
  let notesQuery = supabase.from("teacher_notes").delete();
  let logsQuery = supabase.from("daily_logs").delete();

  if (beforeDate) {
    notesQuery = notesQuery.lte("note_date", beforeDate);
    logsQuery = logsQuery.lte("log_date", beforeDate);
  } else {
    notesQuery = notesQuery.not("student_id", "is", null);
    logsQuery = logsQuery.not("student_id", "is", null);
  }

  const { error: notesErr } = await notesQuery;
  if (notesErr) throw notesErr;

  const { error: logsErr } = await logsQuery;
  if (logsErr) throw logsErr;

  if (includeStudents && !beforeDate) {
    const { error: stuErr } = await supabase
      .from("students")
      .delete()
      .not("id", "is", null);
    if (stuErr) throw stuErr;
  }
}

export async function getTeacherOverview(date = todayISO()) {
  const totalItems = DEFAULT_ADAB_ITEMS.length;

  const [{ data: students, error: stuErr }, { data: logs, error: logErr }, { data: notes, error: noteErr }] =
    await Promise.all([
      supabase.from("students").select("*").order("last_login_at", { ascending: false }),
      supabase.from("daily_logs").select("*").eq("log_date", date),
      supabase.from("teacher_notes").select("*").eq("note_date", date)
    ]);

  if (stuErr) throw stuErr;
  if (logErr) throw logErr;
  if (noteErr) throw noteErr;

  const logMap = new Map((logs || []).map((row) => [row.student_id, row]));
  const noteMap = new Map((notes || []).map((row) => [row.student_id, row.note]));

  return (students || []).map((student) => {
    const log = logMap.get(student.id) || { completed_ids: [], score: 0 };
    const uniqueIds = [...new Set(log.completed_ids || [])];
    const score = totalItems ? Math.round((uniqueIds.length / totalItems) * 100) : 0;
    return {
      student,
      completedIds: uniqueIds,
      completedCount: uniqueIds.length,
      totalItems,
      score,
      note: noteMap.get(student.id) || ""
    };
  });
}