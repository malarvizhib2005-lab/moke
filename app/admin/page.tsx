"use client";

import { FormEvent, useMemo, useState } from "react";

type Turn = {
  question: string;
  answer?: string;
  score?: number;
  evaluation?: { feedback: string };
};
type StudentRecord = {
  student: { name: string; studentId: string };
  role: string;
  skills: string[];
  difficulty: string;
  status: string;
  turns: Turn[];
  report?: { overallScore?: number };
  updatedAt: number;
};

async function getError(response: Response) {
  const body = await response.json().catch(() => null);
  return body?.error || `Request failed (${response.status})`;
}

function csvCell(value: unknown) {
  let text = String(value ?? "");
  if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export default function AdminPage() {
  const [token, setToken] = useState("");
  const [records, setRecords] = useState<StudentRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [authorized, setAuthorized] = useState(false);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return records;
    return records.filter(record =>
      record.student.name.toLowerCase().includes(query) ||
      record.student.studentId.toLowerCase().includes(query) ||
      record.role.toLowerCase().includes(query));
  }, [records, search]);

  async function refreshRecords() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/students", {
        headers: { "x-admin-token": token },
        cache: "no-store",
      });
      if (!response.ok) throw new Error(await getError(response));
      const body = await response.json() as { students: StudentRecord[] };
      setRecords(body.students);
      setAuthorized(true);
    } catch (reason) {
      setAuthorized(false);
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  }

  async function loadRecords(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await refreshRecords();
  }

  function exportCsv() {
    const headings = ["Student ID", "Name", "Role", "Skills", "Status", "Difficulty", "Score", "Interview details", "Updated"];
    const rows = filteredRecords.map(record => [
      record.student.studentId,
      record.student.name,
      record.role,
      record.skills.join(", "),
      record.status,
      record.difficulty,
      record.report?.overallScore ?? "",
      record.turns.map((turn, index) => `Q${index + 1}: ${turn.question}\nAnswer: ${turn.answer || ""}\nScore: ${turn.score ?? ""}\nFeedback: ${turn.evaluation?.feedback || ""}`).join("\n\n"),
      new Date(record.updatedAt).toISOString(),
    ]);
    const csv = [headings, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "student-interviews.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <a className="brand" href="/">
          <span className="brand-mark">M</span>
          <span>mockmate<span className="brand-period">.</span></span>
        </a>
        <a className="admin-back-link" href="/">Back to interview</a>
      </header>

      <section className="admin-intro">
        <span className="section-kicker">TEACHER VIEW</span>
        <h1>Student interviews</h1>
        <p>Review saved interview records, answers, scores, and reports.</p>
      </section>

      {!authorized && (
        <form className="admin-login" onSubmit={loadRecords}>
          <label htmlFor="admin-token">ADMIN ACCESS TOKEN</label>
          <div className="admin-login-row">
            <input id="admin-token" type="password" autoComplete="current-password" value={token} onChange={event => setToken(event.target.value)} required placeholder="Enter the ADMIN_TOKEN from .env.local" />
            <button className="primary-button" type="submit" disabled={loading || !token}>{loading ? "Connecting…" : "Open dashboard"}<span>↗</span></button>
          </div>
          <p>Records are available only to staff with the configured admin token.</p>
        </form>
      )}

      {error && <div className="admin-error" role="alert">{error}</div>}

      {authorized && (
        <section className="records-panel">
          <div className="records-toolbar">
            <label className="records-search">
              <span>SEARCH RECORDS</span>
              <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name, ID, or role" />
            </label>
            <div className="records-actions">
              <span>{filteredRecords.length} of {records.length} students</span>
              <button className="secondary-button" type="button" onClick={exportCsv} disabled={!filteredRecords.length}>Export CSV</button>
              <button className="secondary-button" type="button" onClick={() => { void refreshRecords(); }}>Refresh</button>
            </div>
          </div>

          {!filteredRecords.length ? (
            <div className="records-empty">{records.length ? "No students match your search." : "No student interview records yet."}</div>
          ) : (
            <div className="student-records">
              {filteredRecords.map(record => (
                <details className="student-record" key={record.student.studentId}>
                  <summary>
                    <span className="student-avatar">{record.student.name.trim().charAt(0).toUpperCase() || "S"}</span>
                    <span className="student-identity"><strong>{record.student.name}</strong><small>{record.student.studentId}</small></span>
                    <span className="student-role">{record.role}</span>
                    <span className={`record-status record-status-${record.status}`}>{record.status.replace("_", " ")}</span>
                    <span className="student-score">{record.report?.overallScore !== undefined ? `${record.report.overallScore} / 10` : "—"}</span>
                    <span className="record-chevron">⌄</span>
                  </summary>
                  <div className="student-record-body">
                    <div className="student-meta">
                      <span><b>Skills</b>{record.skills.join(", ")}</span>
                      <span><b>Level</b>{record.difficulty}</span>
                      <span><b>Last activity</b>{new Date(record.updatedAt).toLocaleString()}</span>
                    </div>
                    {record.turns.map((turn, index) => (
                      <article className="student-turn" key={`${record.student.studentId}-${index}`}>
                        <div className="turn-heading"><strong>Question {index + 1}</strong>{turn.score !== undefined && <span>{turn.score} / 10</span>}</div>
                        <p>{turn.question}</p>
                        <div className="turn-answer"><b>Student answer</b><p>{turn.answer || "Not answered yet."}</p></div>
                        {turn.evaluation?.feedback && <div className="turn-feedback"><b>Feedback</b><p>{turn.evaluation.feedback}</p></div>}
                      </article>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
