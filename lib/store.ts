import Database from "better-sqlite3";
import type { Difficulty, Evaluation } from "./adaptive";
export type Turn = { question: string; difficulty: Difficulty; answer?: string; evaluation?: Evaluation; score?: number };
export type Student = { name: string; studentId: string };
export type Session = {
  id: string; token: string; skills: string[]; role: string; difficulty: Difficulty; total: number;
  student?: Student;
  status: "generating" | "awaiting_answer" | "evaluating" | "completed" | "error";
  turns: Turn[]; report?: unknown; error?: string; updatedAt: number;
};
const g = globalThis as any;
function db(): Database.Database {
  if (!g.db) {
    g.db = new Database(process.env.DB_PATH || "interview.db");
    g.db.pragma("journal_mode = WAL");
    g.db.pragma("busy_timeout = 5000");
    g.db.exec("CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, data TEXT NOT NULL, student_id TEXT)");
    const columns = g.db.prepare("PRAGMA table_info(sessions)").all() as { name: string }[];
    if (!columns.some(column => column.name === "student_id")) {
      g.db.exec("ALTER TABLE sessions ADD COLUMN student_id TEXT");
    }
    g.db.exec("CREATE UNIQUE INDEX IF NOT EXISTS sessions_student_id_unique ON sessions(student_id COLLATE NOCASE) WHERE student_id IS NOT NULL");
  }
  return g.db;
}
export function save(s: Session) {
  s.updatedAt = Date.now();
  db().prepare("INSERT INTO sessions (id, data, student_id) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, student_id = excluded.student_id")
    .run(s.id, JSON.stringify(s), s.student?.studentId ?? null);
}
export function load(id: string): Session | undefined {
  const row = db().prepare("SELECT data FROM sessions WHERE id = ?").get(id) as { data: string } | undefined;
  return row && JSON.parse(row.data);
}
export function hasStudentId(studentId: string): boolean {
  return Boolean(db().prepare("SELECT 1 FROM sessions WHERE student_id = ? COLLATE NOCASE").get(studentId));
}
export function listStudentSessions(): Session[] {
  const rows = db().prepare("SELECT data FROM sessions WHERE student_id IS NOT NULL ORDER BY rowid DESC").all() as { data: string }[];
  return rows.map(row => JSON.parse(row.data) as Session).sort((a, b) => b.updatedAt - a.updatedAt);
}
