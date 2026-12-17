import { interview } from "./client.mjs";
const n = Number(process.env.STUDENTS || 500), start = Date.now();
const results = await Promise.allSettled(Array.from({ length: n }, () => interview(() => "A test answer")));
const failed = results.filter(r => r.status === "rejected");
console.log({ students: n, completed: n - failed.length, failed: failed.length, seconds: (Date.now() - start) / 1000 });
if (failed[0]) console.log(String(failed[0].reason));
