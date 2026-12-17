import { auth, fail, type Ctx } from "../../../../../lib/http";
import { schedule } from "../../../../../lib/interview";
import { isFull } from "../../../../../lib/queue";
import { load } from "../../../../../lib/store";
export async function POST(req: Request, ctx: Ctx) {
  if (!(await auth(req, ctx))) return fail(404, "Session not found");
  const b = await req.json().catch(() => null);
  if (typeof b?.answer !== "string" || !b.answer.trim() || b.answer.length > 5000) return fail(400, "Invalid answer");
  if (isFull()) return fail(503, "Server busy, retry shortly");
  // no await between this read and the save, so double submits cannot both pass
  const s = load((await ctx.params).id)!;
  if (s.status !== "awaiting_answer" || b.questionNo !== s.turns.length) return fail(409, "Not expecting this answer");
  s.turns.at(-1)!.answer = b.answer;
  schedule(s, "evaluating");
  return Response.json({ status: s.status }, { status: 202 });
}
