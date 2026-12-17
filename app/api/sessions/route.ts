import { randomUUID } from "node:crypto";
import { fail } from "../../../lib/http";
import { schedule } from "../../../lib/interview";
import { isFull } from "../../../lib/queue";
import { hasStudentId, type Session } from "../../../lib/store";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const { studentName, studentId, skills, role, difficulty, total = 5 } = b ?? {};
  if (typeof studentName !== "string" || !studentName.trim() || studentName.trim().length > 100 ||
      typeof studentId !== "string" || !studentId.trim() || studentId.trim().length > 50 ||
      !Array.isArray(skills) || !skills.length || skills.length > 20 || !skills.every(x => typeof x === "string" && x.trim().length > 0 && x.length < 50) ||
      typeof role !== "string" || !role || role.length > 100 || !["easy", "medium", "hard"].includes(difficulty) ||
      !Number.isInteger(total) || total < 1 || total > 10) return fail(400, "Invalid input");
  const normalizedStudentId = studentId.trim();
  if (hasStudentId(normalizedStudentId)) return fail(409, "A record already exists for this Student ID");
  if (isFull()) return fail(503, "Server busy, retry shortly");
  const s: Session = {
    id: randomUUID(), token: randomUUID(), student: { name: studentName.trim(), studentId: normalizedStudentId },
    skills: skills.map((skill: string) => skill.trim()), role: role.trim(), difficulty, total,
    status: "generating", turns: [], updatedAt: 0,
  };
  schedule(s, "generating");
  return Response.json({ id: s.id, token: s.token }, { status: 202 });
}
