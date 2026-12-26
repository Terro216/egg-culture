import { Worker } from "node:worker_threads";
import { resolve } from "node:path";
import type { SocialCard } from "../shared/social.ts";

export class SocialRendererBusyError extends Error {}
type Job = { key: string; card: SocialCard; resolve: (png: Buffer) => void; reject: (error: Error) => void };

// One bounded worker keeps procedural game generation and font shaping off HTTP's thread.
export function createSocialRenderer() {
  const queue: Job[] = [], pending = new Map<string, Promise<Buffer>>();
  let worker: Worker | null = null, active: Job | null = null, timer: ReturnType<typeof setTimeout> | undefined;
  function fail(source: Worker) {
    if (worker !== source) return;
    worker = null; clearTimeout(timer); timer = undefined;
    const jobs = [...(active ? [active] : []), ...queue.splice(0)]; active = null;
    for (const job of jobs) job.reject(new Error("Social renderer unavailable"));
    void source.terminate();
  }
  function start() {
    if (active || !queue.length) return;
    if (!worker) {
      const source = new Worker(resolve(process.cwd(), "scripts/social-image-worker.mjs"), { execArgv: ["--experimental-strip-types"], resourceLimits: { maxOldGenerationSizeMb: 128 } });
      worker = source;
      source.on("error", () => fail(source));
      source.on("exit", () => { if (worker === source) fail(source); });
      source.on("message", (result: { key: string; png?: Uint8Array; error?: boolean }) => {
        if (worker !== source || !active || result.key !== active.key) return;
        clearTimeout(timer); timer = undefined;
        const job = active; active = null;
        if (result.error || !result.png) job.reject(new Error("Social renderer unavailable"));
        else job.resolve(Buffer.from(result.png));
        source.unref(); start();
      });
    }
    active = queue.shift()!;
    const source = worker; source.ref();
    timer = setTimeout(() => fail(source), 10000);
    source.postMessage({ key: active.key, card: active.card });
  }
  function render(card: SocialCard) {
    const key = JSON.stringify(card);
    let job = pending.get(key);
    if (!job) {
      if (pending.size >= 8) return Promise.reject(new SocialRendererBusyError("Social renderer busy"));
      job = new Promise<Buffer>((resolve, reject) => queue.push({ key, card, resolve, reject }));
      pending.set(key, job);
      void job.finally(() => pending.delete(key)).catch(() => {});
      start();
    }
    return job;
  }
  return { render, async close() { if (worker) { const source = worker; fail(source); await source.terminate(); } } };
}

export const socialRenderer = createSocialRenderer();
