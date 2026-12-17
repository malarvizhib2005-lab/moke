"use client";

import { FormEvent, useEffect, useState } from "react";

type Difficulty = "easy" | "medium" | "hard";
type Turn = {
  question: string;
  difficulty: Difficulty;
  answer?: string;
  score?: number;
  evaluation?: {
    correctness: number;
    depth: number;
    relevance: number;
    feedback: string;
  };
};
type Session = {
  status: "generating" | "awaiting_answer" | "evaluating" | "completed" | "error";
  turns: Turn[];
  total: number;
  error?: string;
};
type Report = {
  overallScore: number;
  strengths: string[];
  weakAreas: string[];
  suggestions: string[];
};
type Credentials = { id: string; token: string };

async function responseError(response: Response) {
  const body = await response.json().catch(() => null);
  return body?.error || `Request failed (${response.status})`;
}

export default function Page() {
  const [studentName, setStudentName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [role, setRole] = useState("Backend Developer");
  const [skills, setSkills] = useState("Python, FastAPI, MySQL");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [total, setTotal] = useState(5);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pollVersion, setPollVersion] = useState(0);

  useEffect(() => {
    if (!credentials) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      try {
        const headers = { "x-token": credentials.token };
        const response = await fetch(`/api/sessions/${credentials.id}`, { headers });
        if (!response.ok) throw new Error(await responseError(response));
        const current = (await response.json()) as Session;
        if (!active) return;
        setSession(current);
        if (current.status === "completed") {
          const result = await fetch(`/api/sessions/${credentials.id}/report`, { headers });
          if (!result.ok) throw new Error(await responseError(result));
          const finalReport = (await result.json()) as Report;
          if (active) setReport(finalReport);
          return;
        }
        if (current.status === "error") return;
        timer = setTimeout(poll, 800);
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : String(reason));
      }
    };

    void poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [credentials, pollVersion]);

  async function startInterview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setReport(null);
    setSession(null);
    setCredentials(null);
    setAnswer("");
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          studentName: studentName.trim(),
          studentId: studentId.trim(),
          role: role.trim(),
          skills: skills.split(",").map(skill => skill.trim()).filter(Boolean),
          difficulty,
          total,
        }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      const created = (await response.json()) as Credentials;
      setCredentials(created);
      setSession({ status: "generating", turns: [], total });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!credentials || !session || !answer.trim()) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/sessions/${credentials.id}/answers`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-token": credentials.token,
        },
        body: JSON.stringify({ questionNo: session.turns.length, answer: answer.trim() }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      setAnswer("");
      setSession({ ...session, status: "evaluating" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  async function retryInterview() {
    if (!credentials) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/sessions/${credentials.id}/retry`, {
        method: "POST",
        headers: { "x-token": credentials.token },
      });
      if (!response.ok) throw new Error(await responseError(response));
      setSession(session ? { ...session, status: session.turns.at(-1)?.answer ? "evaluating" : "generating" } : null);
      setPollVersion(version => version + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  const active = Boolean(credentials && session && session.status !== "completed");
  const currentQuestion = session?.turns.at(-1);
  const canAnswer = session?.status === "awaiting_answer" && currentQuestion;

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="MockMate home">
          <span className="brand-mark">M</span>
          <span>mockmate<span className="brand-period">.</span></span>
        </a>
        <div className="topbar-actions">
          <a className="admin-link" href="/admin">Teacher dashboard</a>
          <span className="topbar-note"><span className="live-dot" /> AI interview practice</span>
        </div>
      </header>

      <section className="hero">
        <div className="eyebrow"><span className="sparkle">✳</span> YOUR NEXT INTERVIEW STARTS HERE</div>
        <h1>Practice with purpose.<br /><span>Show what you know.</span></h1>
        <p className="hero-copy">A personal, adaptive interview that meets you where you are and helps you get better with every answer.</p>
      </section>

      <section className="workspace">
        <div className="setup-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">01 / SET UP</span>
              <h2>Make it yours</h2>
            </div>
            <span className="heading-icon">✳</span>
          </div>
          <form onSubmit={startInterview} className="setup-form">
            <label>
              <span>STUDENT NAME</span>
              <input value={studentName} onChange={event => setStudentName(event.target.value)} maxLength={100} required placeholder="Your full name" disabled={active} />
            </label>
            <label>
              <span>STUDENT ID</span>
              <input value={studentId} onChange={event => setStudentId(event.target.value)} maxLength={50} required placeholder="Your unique student ID" disabled={active} />
            </label>
            <label>
              <span>ROLE YOU’RE PREPARING FOR</span>
              <input value={role} onChange={event => setRole(event.target.value)} maxLength={100} required placeholder="e.g. Backend Developer" disabled={active} />
            </label>
            <label>
              <span>SKILLS <small>Separate with commas</small></span>
              <input value={skills} onChange={event => setSkills(event.target.value)} required placeholder="e.g. Python, APIs, SQL" disabled={active} />
            </label>
            <div className="field-row">
              <label>
                <span>STARTING LEVEL</span>
                <select value={difficulty} onChange={event => setDifficulty(event.target.value as Difficulty)} disabled={active}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </label>
              <label>
                <span>QUESTIONS</span>
                <select value={total} onChange={event => setTotal(Number(event.target.value))} disabled={active}>
                  {[3, 5, 7, 10].map(count => <option key={count} value={count}>{count} questions</option>)}
                </select>
              </label>
            </div>
            <button className="primary-button" type="submit" disabled={busy || active || !studentName.trim() || !studentId.trim() || !role.trim() || !skills.trim()}>
              {busy && !credentials ? "Setting things up…" : active ? "Interview in progress" : credentials ? "Start a new interview" : "Start my interview"}
              <span aria-hidden="true">↗</span>
            </button>
          </form>
          <div className="privacy-note"><span>✦</span> No pressure. Just practice. Your session is private.</div>
        </div>

        <div className="interview-card" aria-live="polite">
          {!session && (
            <div className="empty-state">
              <div className="empty-art">
                <span className="art-sun">✳</span>
                <span className="art-line art-line-one" />
                <span className="art-line art-line-two" />
                <span className="art-dot art-dot-one" />
                <span className="art-dot art-dot-two" />
              </div>
              <span className="section-kicker">YOUR PRACTICE SPACE</span>
              <h2>A good answer starts<br />with a little practice.</h2>
              <p>Set up your interview and your first question will appear here.</p>
              <div className="mini-steps"><span>01 &nbsp; Set your focus</span><i /> <span>02 &nbsp; Answer honestly</span><i /> <span>03 &nbsp; Grow from feedback</span></div>
            </div>
          )}

          {session && (
            <div className="interview-content">
              <div className="interview-topline">
                <span className="section-kicker">YOUR INTERVIEW</span>
                <span className={`status-pill status-${session.status}`}>
                  <span className="status-dot" />
                  {session.status === "awaiting_answer" ? "Your turn" : session.status === "completed" ? "Complete" : session.status === "error" ? "Needs attention" : "Working on it"}
                </span>
              </div>
              <div className="progress-label">
                <span>QUESTION {Math.min(session.turns.length, session.total)} <span className="muted">/ {session.total}</span></span>
                <span>{Math.round((session.turns.length / session.total) * 100)}%</span>
              </div>
              <div className="progress-track"><span style={{ width: `${Math.min(100, (session.turns.length / session.total) * 100)}%` }} /></div>

              {session.status === "generating" && <div className="waiting-state"><span className="loader" /> Finding the right question for you…</div>}
              {session.status === "evaluating" && <div className="waiting-state"><span className="loader" /> Thinking through your answer…</div>}

              {currentQuestion && (
                <div className="question-block">
                  <span className="question-label">QUESTION {session.turns.length} <span className="difficulty-tag">{currentQuestion.difficulty}</span></span>
                  <h2>{currentQuestion.question}</h2>
                  {currentQuestion.evaluation && (
                    <div className="feedback-box">
                      <div className="feedback-score"><span>YOUR SCORE</span><strong>{currentQuestion.score}<small> / 10</small></strong></div>
                      <p>{currentQuestion.evaluation.feedback}</p>
                    </div>
                  )}
                  {canAnswer && (
                    <form className="answer-form" onSubmit={submitAnswer}>
                      <label htmlFor="answer">YOUR ANSWER</label>
                      <textarea id="answer" value={answer} onChange={event => setAnswer(event.target.value)} maxLength={5000} rows={5} placeholder="Take a breath and explain how you’d approach it…" required />
                      <div className="answer-footer"><span>{answer.length} / 5000</span><button className="primary-button send-button" type="submit" disabled={busy || !answer.trim()}>Submit answer <span aria-hidden="true">↗</span></button></div>
                    </form>
                  )}
                </div>
              )}

              {session.status === "error" && (
                <div className="error-panel">
                  <strong>We hit a snag.</strong>
                  <p>{session.error || "The interview step could not be completed."}</p>
                  <button className="secondary-button" onClick={retryInterview} disabled={busy}>{busy ? "Retrying…" : "Try again"}</button>
                </div>
              )}

              {session.status === "completed" && (
                <div className="report">
                  <div className="complete-icon">✓</div>
                  <span className="section-kicker">THAT’S A WRAP</span>
                  <h2>You showed up.<br /><span>That’s how it starts.</span></h2>
                  {report ? (
                    <>
                      <div className="overall-score"><span>OVERALL SCORE</span><strong>{report.overallScore}<small> / 10</small></strong></div>
                      <div className="report-columns">
                        <ReportList title="What went well" items={report.strengths} />
                        <ReportList title="Room to grow" items={report.weakAreas} />
                        <ReportList title="Next steps" items={report.suggestions} />
                      </div>
                    </>
                  ) : <div className="waiting-state"><span className="loader" /> Preparing your feedback…</div>}
                  <button className="secondary-button" onClick={() => { setCredentials(null); setSession(null); setReport(null); setError(""); }}>Practice again</button>
                </div>
              )}

              {session.turns.length > 1 && session.status !== "completed" && (
                <div className="past-answers">
                  {session.turns.slice(0, -1).map((turn, index) => turn.evaluation && (
                    <div className="past-score" key={`${index}-${turn.question}`}>Q{index + 1} <span>{turn.score} / 10</span></div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <footer className="page-footer"><span>mockmate<span className="brand-period">.</span></span><span>Better prepared, one question at a time.</span></footer>
      {error && <div className="toast-error" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error">×</button></div>}
    </main>
  );
}

function ReportList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="report-list">
      <h3>{title}</h3>
      {items.length ? <ul>{items.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p>No notes this time.</p>}
    </div>
  );
}
