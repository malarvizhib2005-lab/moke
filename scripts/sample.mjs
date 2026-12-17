import { writeFileSync } from "node:fs";
import { interview } from "./client.mjs";
const answers = ["FastAPI is an async Python framework using type hints and Pydantic for validation and automatic docs.", "I don't know.", "An index is a B-tree that speeds up lookups but slows writes."];
const s = await interview(n => answers[n - 1]);
writeFileSync("SAMPLE.md", "# Sample interview\n\n```json\n" + JSON.stringify({ turns: s.turns, report: s.report }, null, 2) + "\n```\n");
console.log("Wrote SAMPLE.md");
