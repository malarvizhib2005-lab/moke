import { load, type Session } from "./store";
export const fail = (status: number, error: string) => Response.json({ error }, { status });
export type Ctx = { params: Promise<{ id: string }> };
export async function auth(req: Request, ctx: Ctx): Promise<Session | undefined> {
  const s = load((await ctx.params).id);
  return s && req.headers.get("x-token") === s.token ? s : undefined;
}
export const view = ({ token, ...s }: Session) => s;
