import { auth, fail, type Ctx } from "../../../../../lib/http";
export async function GET(req: Request, ctx: Ctx) {
  const s = await auth(req, ctx);
  if (!s) return fail(404, "Session not found");
  return s.report ? Response.json(s.report) : fail(409, `Report not ready: ${s.status}`);
}
