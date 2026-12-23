import { tasks, type Tasks } from './tasks';
import type { Claim } from './types';

const LIMIT_MS = 4000;
let worker: Worker | null = null;
let next = 1;
const waiting = new Map<number, { ok: (v: never) => void; fail: (e: Error) => void; timer: ReturnType<typeof setTimeout> }>();

function stop(reason: string) {
  worker?.terminate();
  worker = null;
  for (const w of waiting.values()) { clearTimeout(w.timer); w.fail(new Error(reason)); }
  waiting.clear();
}
function start(): Worker {
  const w = new Worker(new URL('./sandbox.worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = (e: MessageEvent<{ id: number; value?: unknown; error?: string }>) => {
    const job = waiting.get(e.data.id);
    if (!job) return;
    clearTimeout(job.timer);
    waiting.delete(e.data.id);
    if (e.data.error) job.fail(new Error(e.data.error)); else job.ok(e.data.value as never);
  };
  w.onerror = () => stop('The sandbox stopped');
  return w;
}
export function inSandbox<K extends keyof Tasks>(name: K, ...args: Parameters<Tasks[K]>): Promise<Awaited<ReturnType<Tasks[K]>>> {
  worker ??= start();
  const id = next++;
  return new Promise((ok, fail) => {
    waiting.set(id, { ok, fail, timer: setTimeout(() => stop('That took too long'), LIMIT_MS) });
    worker!.postMessage({ id, name, args });
  });
}
/** Code claims go to the sandbox worker. Plain maths claims are quick and safe on the page. */
export function compute<K extends keyof Tasks>(claims: Claim | Claim[], name: K, ...args: Parameters<Tasks[K]>): Promise<ReturnType<Tasks[K]>> {
  if ([claims].flat().some((c) => c.code)) return inSandbox(name, ...args);
  return new Promise((ok) => ok((tasks[name] as unknown as (...a: Parameters<Tasks[K]>) => ReturnType<Tasks[K]>)(...args)));
}
