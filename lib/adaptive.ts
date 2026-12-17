export type Difficulty = "easy" | "medium" | "hard";
export type Evaluation = { correctness: number; depth: number; relevance: number; feedback: string };
const levels: Difficulty[] = ["easy", "medium", "hard"];
export const score = (e: Evaluation) =>
  Math.round((e.correctness * 0.5 + e.depth * 0.3 + e.relevance * 0.2) * 10) / 10;
export function nextStep(current: Difficulty, s: number) {
  const i = levels.indexOf(current);
  if (s >= 7.5) return { difficulty: levels[Math.min(i + 1, 2)], mode: "deeper" as const };
  if (s < 4.5) return { difficulty: levels[Math.max(i - 1, 0)], mode: "simpler" as const };
  return { difficulty: current, mode: "related" as const };
}
