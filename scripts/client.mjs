import { randomUUID } from "node:crypto";

const BASE = process.env.BASE_URL || "http://localhost:3000";
export async function interview(answerFor) {
  let token;
  const studentId = randomUUID();
  const call = async (path, body) => {
    const res = await fetch(BASE + path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", ...(token && { "x-token": token }) }, body: body && JSON.stringify(body) });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    return res.json();
  };
  const created = await call("/api/sessions", {
    studentName: "Sample Student",
    studentId,
    skills: ["Python", "FastAPI", "MySQL"],
    role: "Backend Developer",
    difficulty: "medium",
    total: 3,
  });
  token = created.token;
  const path = `/api/sessions/${created.id}`;
  for (;;) {
    const s = await call(path);
    if (s.status === "completed") return s;
    if (s.status === "error") throw new Error(s.error);
    if (s.status === "awaiting_answer") await call(path + "/answers", { questionNo: s.turns.length, answer: answerFor(s.turns.length) });
    await new Promise(r => setTimeout(r, 500));
  }
}
