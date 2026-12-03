import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const distDir = resolve(root, 'dist');

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

// Bundle browser-side Netlify Identity + Cloud Sync bridge
await build({
  entryPoints: [resolve(root, 'src/auth-bridge.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  outfile: resolve(distDir, 'auth.bundle.js')
});

// Copy static PWA shell assets into dist/
const staticFiles = ['index.html', 'styles.css', 'app.js', 'manifest.json', 'sw.js'];
for (const file of staticFiles) {
  cpSync(resolve(root, file), resolve(distDir, file));
}
cpSync(resolve(root, 'icons'), resolve(distDir, 'icons'), { recursive: true });

console.log('LOCKED IN build complete -> dist/');
