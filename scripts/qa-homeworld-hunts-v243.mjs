/** Build the native Garage browser fixture. Preview remains owned by sites-preview. */
import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const output = resolve(process.argv[2] ?? 'work-local/hunts-qa-v243');
await mkdir(output, { recursive: true });
await build({ entryPoints: ['tests/browser/homeworld-hunts-v243.fixture.tsx'], bundle: true, outdir: output,
  entryNames: 'fixture', platform: 'browser', format: 'esm', target: 'es2022', jsx: 'automatic', minify: true,
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning' });
await writeFile(resolve(output, 'index.html'), `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Recette Traversée · Pistes et comportements régionaux V243</title><link rel="stylesheet" href="./fixture.css"><style>html,body{margin:0;background:#0d1712;color:#eee4ca;font:16px system-ui}body{padding:20px}.qa-controls{position:fixed;z-index:500;bottom:8px;right:8px;max-width:min(640px,92vw);background:#101b16f5;border:1px solid #aa9565;font-size:13px}.qa-controls summary{cursor:pointer;padding:9px 12px;color:#d9c99e}.qa-controls-panel{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px;max-height:40svh;overflow:auto}.qa-controls button,.qa-controls select{padding:8px;color:#eee4ca;background:#27382b;border:1px solid #857950}.qa-controls label{display:grid;gap:4px;max-width:100%}.qa-controls select{max-width:100%}.qa-controls output{color:#c1cbb4;flex:1 0 100%}</style><div id="root"></div><script type="module" src="./fixture.js"></script></html>`);
console.log(`Native traversal and route-network fixture built in ${output}`);
