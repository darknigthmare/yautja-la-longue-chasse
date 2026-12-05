import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

// A local QA surface using the actual game components and command handlers.
// No synthetic campaign save, fixture actors, or public deployment is created.
const root = process.cwd();
const out = process.argv[2];
if (!out || !path.isAbsolute(out)) throw new Error('Provide an absolute preview directory.');
const dist = path.join(out, 'dist');
await fs.mkdir(dist, { recursive: true });
await fs.mkdir(path.join(out, '.openai'), { recursive: true });
await fs.writeFile(path.join(out, 'package.json'), JSON.stringify({ name: 'clan-war-native-review-v243', private: true, type: 'module' }) + '\n');
await fs.writeFile(path.join(out, '.openai/hosting.json'), JSON.stringify({ static: { directory: 'dist' } }) + '\n');
const gameLink = path.join(dist, 'game');
try { await fs.symlink(path.join(root, 'public/game'), gameLink, 'dir'); }
catch (error) { if (error.code !== 'EEXIST' || await fs.realpath(gameLink) !== await fs.realpath(path.join(root, 'public/game'))) throw error; }
const audioLink = path.join(dist, 'audio');
try { await fs.symlink(path.join(root, 'public/audio'), audioLink, 'dir'); }
catch (error) { if (error.code !== 'EEXIST' || await fs.realpath(audioLink) !== await fs.realpath(path.join(root, 'public/audio'))) throw error; }
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ClanWars · recette V243</title><link rel="stylesheet" href="/app.css"><style>html,body,#root{margin:0;min-height:100%;background:#0b1410;color:#e4e6d3;font-family:system-ui,sans-serif}*{box-sizing:border-box}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
await fs.writeFile(path.join(dist, 'index.html'), html);
for (const route of ['clan-war/rts', 'clan-war/atelier', 'clan-war/assault']) {
  await fs.mkdir(path.join(dist, route), { recursive: true });
  await fs.writeFile(path.join(dist, route, 'index.html'), html);
}
const result = await build({
  absWorkingDir: root,
  stdin: { resolveDir: root, loader: 'tsx', sourcefile: 'clan-war-review-v243.tsx', contents: `
    import {createRoot} from 'react-dom/client';
    import Rts from './app/game/ClanWarRts25dV234';
    import Gallery from './app/game/ClanWarArtGalleryV235';
    import Operations from './app/game/ClanWarOperationsV115';
    import {DEFAULT_WAR_RULES_V6 as rules} from './app/game/systems/clanWarBibleV6';
    const search = new URLSearchParams(location.search);
    const mission = search.get('mission') || 'W3-RTS17';
    createRoot(document.getElementById('root')!).render(
      location.pathname.includes('atelier') || search.has('atelier') ? <Gallery/> :
      location.pathname.includes('assault') || search.has('assault') ? <Operations rules={rules} persist={false}/> :
      <Rts rules={rules} standalone initialMissionId={mission}/>
    );
  ` },
  bundle: true, write: true, platform: 'browser', format: 'esm', target: 'es2022',
  outfile: path.join(dist, 'app.js'), jsx: 'automatic', external: ['/game/*'],
  metafile: true, logLevel: 'silent',
});
const digest = value => createHash('sha256').update(value).digest('hex');
const inputs = [];
for (const file of Object.keys(result.metafile.inputs).filter(file => !file.includes('node_modules') && !file.includes('clan-war-review-v243.tsx')).sort()) {
  inputs.push({ path: file, sha256: digest(await fs.readFile(path.join(root, file))) });
}
const outputs = [];
for (const file of ['app.js', 'app.css']) {
  const contents = await fs.readFile(path.join(dist, file));
  outputs.push({ file, bytes: contents.length, sha256: digest(contents) });
}
const proof = { schema: 'clan-war-preview-build.v243', scope: 'Native browser components bundled for local QA; not a Next production build.', inputs, outputs, warnings: result.warnings.map(item => item.text) };
await fs.writeFile(path.join(root, 'art-source/clan-war-v243/preview-build.json'), JSON.stringify(proof, null, 2) + '\n');
console.log(JSON.stringify({ previewDirectory: out, inputs: inputs.length, outputs, warnings: proof.warnings }));
