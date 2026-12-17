import type { Evaluation } from "./adaptive";
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
let slot = 0;
async function rateLimit() {
  const gap = 60000 / Number(process.env.GEMINI_RPM || 60);
  const at = Math.max(Date.now(), slot);
  slot = at + gap;
  await sleep(at - Date.now());
}
export async function generate<T>(prompt: string, valid: (x: any) => boolean, mock: T): Promise<T> {
  if (process.env.MOCK_AI === "1") { await sleep(100); return mock; }
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  let last: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    await rateLimit();
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }),
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) {
        const err = new Error(`Gemini HTTP ${res.status}`);
        if (res.status !== 429 && res.status < 500) throw Object.assign(err, { fatal: true });
        throw err;
      }
      const json = await res.json();
      const out = JSON.parse(json.candidates[0].content.parts[0].text);
      if (!valid(out)) throw new Error("Invalid AI response shape");
      return out as T;
    } catch (e: any) {
      last = e;
      if (e.fatal) break;
      await sleep(1000 * 2 ** attempt + Math.random() * 500);
    }
  }
  throw last;
}
export const isQuestion = (x: any) => typeof x?.question === "string" && x.question.length > 5;
export const isEvaluation = (x: any): x is Evaluation =>
  ["correctness", "depth", "relevance"].every(k => typeof x?.[k] === "number" && x[k] >= 0 && x[k] <= 10) && typeof x.feedback === "string";
export const isReport = (x: any) => ["strengths", "weakAreas", "suggestions"].every(k => Array.isArray(x?.[k]));
