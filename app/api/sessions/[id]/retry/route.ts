import { auth, fail, type Ctx } from "../../../../../lib/http";
import { schedule } from "../../../../../lib/interview";
export async function POST(req: Request, ctx: Ctx) {
  const s = await auth(req, ctx);
  if (!s) return fail(404, "Session not found");
  if (s.status !== "error") return fail(409, "Nothing to retry");
  schedule(s, s.turns.at(-1)?.answer ? "evaluating" : "generating");
  return Response.json({ status: s.status }, { status: 202 });
}
