import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

/** The browser itself blocks anything that is not part of the game: no other sites, no inline scripts, no eval. */
const POLICY = "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'";

/** Writes sw.js with the list of every built file, so the game works offline after one visit. */
function offline(): Plugin {
  return {
    name: 'detective-offline',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' }],
    generateBundle(_o, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && !f.endsWith('sw.js'));
      const list = ['./', './icon.svg', './manifest.webmanifest', ...files.filter((f) => f !== 'index.html').map((f) => './' + f)];
      const version = createHash('sha256').update([POLICY, ...list, ...['index.html', 'public/icon.svg', 'public/manifest.webmanifest', 'src/sw-template.js'].map((f) => readFileSync(f, 'utf8'))].join('|')).digest('hex').slice(0, 10);
      const src = readFileSync('src/sw-template.js', 'utf8')
        .replace('__FILES__', JSON.stringify(list))
        .replace('__VERSION__', version);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), offline()],
  build: { target: 'es2022', manifest: true },
  worker: { format: 'es' },
  test: { environment: 'node', include: ['src/**/*.test.{ts,tsx}'] },
});
