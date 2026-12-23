/** The sandbox. It has no page, and it removes its own ways to reach the network before it runs anything. */
import { tasks } from './tasks';

for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches']) {
  try { Object.defineProperty(self, name, { value: undefined, configurable: false }); } catch { /* already locked */ }
}
self.onmessage = async (e: MessageEvent<{ id: number; name: keyof typeof tasks; args: unknown[] }>) => {
  const { id, name, args } = e.data;
  try {
    const value = await (tasks[name] as (...a: unknown[]) => unknown)(...args);
    self.postMessage({ id, value });
  } catch (err) {
    self.postMessage({ id, error: err instanceof Error ? err.message : 'The program stopped' });
  }
};
