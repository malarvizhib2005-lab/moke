import { auth, fail, view, type Ctx } from "../../../../lib/http";
export async function GET(req: Request, ctx: Ctx) {
  const s = await auth(req, ctx);
  return s ? Response.json(view(s)) : fail(404, "Session not found");
}
