/** Render Vrakh-Sen's existing appearance, or the explicit V2 recipes for Vorr
 * and Torek. These are native renderer captures with individual provenance. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const id = process.argv[2] ?? 'cadet-cendre';
assert.ok(['cadet-cendre', 'apprentice-vorr', 'apprentice-torek'].includes(id), 'Only the three approved native portrait recipes are selected here.');
const root = process.cwd(), run = promisify(execFile), output = path.resolve(`public/game/assets/life-paths-v2/apprentices/${id}.webp`);
const proof = path.resolve(`work/life-paths-v2/mentorship/native-${id}`);
await mkdir(path.dirname(output), { recursive: true }); await mkdir(proof, { recursive: true });
const gitBytes = async file => (await run('git', ['-c', 'gc.auto=0', '-c', 'remote.origin.promisor=true', '-c', 'remote.origin.partialclonefilter=blob:none', 'show', `HEAD:${file}`], { cwd: root, encoding: 'buffer', maxBuffer: 32 * 1024 * 1024 })).stdout;
const jsonFromGit = new Map();
const built = await build({ stdin: { contents: `import React from 'react'; import {createRoot} from 'react-dom/client';
import HunterRigPreview from './app/game/HunterRigPreview'; import {apprenticeAppearanceV2,apprenticePreviewLoadoutV2,apprenticeProfileV2} from './app/game/systems/apprenticeRosterV2';
const id=${JSON.stringify(id)},appearance=apprenticeAppearanceV2(id); window.__portraitAppearance=appearance; window.__portraitName=apprenticeProfileV2(id).name;
createRoot(document.getElementById('actor')).render(<HunterRigPreview appearance={appearance} {...apprenticePreviewLoadoutV2(id)} size={1000} pose="idle" phase={0} speed={0} facing={1} label={apprenticeProfileV2(id).name+' · rendu modulaire du jeu'} style={{position:'absolute',left:-240,top:0}}/>);`, resolveDir: root, loader: 'tsx' },
  bundle: true, minify: true, jsx: 'automatic', format: 'esm', platform: 'browser', write: false, outdir: '/tmp/cadet-cendre-portrait-memory', loader: { '.css': 'local-css' },
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent', plugins: [{ name: 'sparse-tracked-json', setup(plugin) {
    plugin.onResolve({ filter: /\.json$/ }, async args => {
      const file = path.resolve(args.resolveDir, args.path);
      if (existsSync(file)) return;
      const relative = path.relative(root, file); if (relative.startsWith('..')) return;
      const bytes = await gitBytes(relative); jsonFromGit.set(relative, bytes);
      return { path: relative, namespace: 'tracked-json' };
    });
    plugin.onLoad({ filter: /.*/, namespace: 'tracked-json' }, args => ({ contents: jsonFromGit.get(args.path), loader: 'json' }));
  } }] });
const js = built.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = built.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
const assets = new Map(), missing = [], errors = [];
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost'), resource = decodeURIComponent(url.pathname);
  if (resource === '/app.js') { res.writeHead(200, { 'content-type': 'application/javascript' }); res.end(js); return; }
  if (resource === '/app.css') { res.writeHead(200, { 'content-type': 'text/css' }); res.end(css); return; }
  if (resource.startsWith('/game/') && !resource.includes('..')) {
    try { if (!assets.has(resource)) {
      const file = 'public' + resource;
      assets.set(resource, existsSync(path.join(root, file)) ? await readFile(path.join(root, file)) : await gitBytes(file));
    }
    res.writeHead(200, { 'content-type': resource.endsWith('.webp') ? 'image/webp' : resource.endsWith('.svg') ? 'image/svg+xml' : 'image/png' }); res.end(assets.get(resource)); return;
    } catch (error) { missing.push({ resource, message: error.message.slice(0, 250) }); res.writeHead(404); res.end(); return; }
  }
  if (resource === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;width:768px;height:1024px;overflow:hidden}#portrait{position:relative;width:768px;height:1024px;overflow:hidden;background:radial-gradient(ellipse at 50% 32%,#344340 0%,#1d2927 44%,#0b1513 100%)}#actor{position:absolute;inset:0}</style><link rel="stylesheet" href="/app.css"><div id="portrait"><div id="actor"></div></div><script type="module" src="/app.js"></script>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ executablePath: process.env.APPRENTICE_QA_BROWSER || (existsSync('/tmp/chromium') ? '/tmp/chromium' : undefined), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage({ viewport: { width: 768, height: 1024 }, deviceScaleFactor: 1 }); page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.locator('[data-hunter-rig]').waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('img')].length > 8 && [...document.querySelectorAll('img')].every(image => image.complete && image.naturalWidth > 0), { timeout: 30000 });
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
  const appearance = await page.evaluate(() => window.__portraitAppearance);
  assert.equal(await page.locator('[data-hunter-rig]').getAttribute('data-body-morph'), appearance.bodyMorphId);
  assert.equal(await page.locator('[data-hunter-rig]').getAttribute('data-mask'), appearance.biomaskId);
  if (id === 'cadet-cendre') { assert.equal(appearance.skinId, 'ashen-mottle'); assert.equal(appearance.dreadStyleId, 'braided'); assert.equal(appearance.armorTintId, 'gunmetal'); }
  else { assert.equal(appearance.skinId, 'copper-mottle'); assert.ok(appearance.piecesV146); }
  const capture = await page.locator('#portrait').screenshot({ type: 'png' });
  await writeFile(path.join(proof, 'native-render.png'), capture);
  await sharp(capture).webp({ quality: 94 }).toFile(output);
  const report = { id, name: await page.evaluate(() => window.__portraitName), provenance: id === 'cadet-cendre' ? 'existing-game-character-render' : 'interpreted-modular-character-render',
    source: id === 'cadet-cendre' ? 'HunterRigPreview(acolyteAppearanceV1("cadet-cendre"), acolyteLoadoutV1("cadet-cendre"))'
      : `HunterRigPreview(apprenticeAppearanceV2("${id}"), apprenticePreviewLoadoutV2("${id}"))`,
    camera: { width: 768, height: 1024, size: 1000, left: -240, top: 0, pose: 'idle', phase: 0, facing: 1 },
    appearance, humanArtValidation: false, canonOneToOneCertified: false, missing, errors,
    outputSha256: createHash('sha256').update(await readFile(output)).digest('hex'),
    assets: [...assets.entries()].map(([src, bytes]) => ({ src, sha256: createHash('sha256').update(bytes).digest('hex') })),
    sources: Object.fromEntries(await Promise.all(['app/game/HunterRigPreview.tsx', 'app/game/systems/acolyteProfilesV1.ts', 'app/game/systems/apprenticeRosterV2.ts', 'scripts/render-existing-cadet-cendre-portrait-v2.mjs'].map(async file => [file, createHash('sha256').update(await readFile(file)).digest('hex')]))) };
  await writeFile(path.join(proof, 'provenance.json'), JSON.stringify(report, null, 2));
  await writeFile(output.replace(/\.webp$/, '.provenance.json'), JSON.stringify(report, null, 2));
  process.stdout.write(JSON.stringify({ output, assets: assets.size, errors, missing }, null, 2) + '\n');
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
