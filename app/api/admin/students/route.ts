import { timingSafeEqual } from "node:crypto";
import { fail } from "../../../../lib/http";
import { listStudentSessions } from "../../../../lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return fail(503, "Admin access is not configured");

  const provided = req.headers.get("x-admin-token") ?? "";
  const expectedBytes = Buffer.from(expected);
  const providedBytes = Buffer.from(provided);
  if (expectedBytes.length !== providedBytes.length || !timingSafeEqual(expectedBytes, providedBytes)) {
    return fail(401, "Invalid admin token");
  }

  const students = listStudentSessions().map(({ token, ...session }) => session);
  return Response.json({ students });
}
