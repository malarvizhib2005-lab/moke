const g = globalThis as any;
const q: { jobs: (() => Promise<void>)[]; active: number } = (g.queue ??= { jobs: [], active: 0 });
export const isFull = () => q.jobs.length >= 1000;
export function enqueue(job: () => Promise<void>) { q.jobs.push(job); pump(); }
function pump() {
  while (q.active < Number(process.env.AI_CONCURRENCY || 10) && q.jobs.length) {
    q.active++;
    q.jobs.shift()!().catch(console.error).finally(() => { q.active--; pump(); });
  }
}
