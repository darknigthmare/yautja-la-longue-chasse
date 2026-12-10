// Real React panel and reducers with a disposable camp fixture. The input field
// report is synthetic; this does not claim a native HuntCanvas play-through.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = process.cwd(), out = resolve(process.env.APPRENTICE_QA_OUTPUT || 'work/life-paths-v2/mentorship');
await mkdir(out, { recursive: true });
const fixture = `import React,{useState} from 'react'; import {createRoot} from 'react-dom/client';
import Panel from './app/game/ApprenticeMentorshipPanelV2';
import {actApprenticeMentorshipV2} from './app/game/systems/apprenticeMentorshipV2';
import {APPRENTICE_MISSION_IDS_V2} from './app/game/systems/apprenticeRosterV2';
const base={createdAt:'2026-12-01T10:00:00.000Z',updatedAt:'2026-12-09T12:00:00.000Z',prologue:null,
profile:{hunterName:'Mentor de recette',rankId:'blooded',acquiredRankIdV166:'blooded',honor:1500,clanMarks:0,playTimeSeconds:0},
missionProgress:Object.fromEntries(APPRENTICE_MISSION_IDS_V2.map(id=>[id,{status:'available',attempts:0,completions:0,bestScore:0,bestTimeSeconds:null,bestDifficultyId:null,completedObjectiveIds:[],lastPlayedAt:null}]))};
function App(){const[save,setSave]=useState(()=>JSON.parse(localStorage.getItem('mentor-qa')||'null')||base);
window.__qaReturn=()=>{const p=save.missionProgress['desert-sandmaw'];const next={...save,missionProgress:{...save.missionProgress,'desert-sandmaw':{...p,attempts:p.attempts+1,completions:p.completions+1,lastPlayedAt:'2026-12-09T12:00:00.000Z'}}};localStorage.setItem('mentor-qa',JSON.stringify(next));setSave(next);};
return <Panel save={save} onPrepareHunt={id=>{window.__qaPreparedMission=id;}} onAction={command=>{if(window.__qaFailSave)return false;const result=actApprenticeMentorshipV2(save,command);if(!result.ok){window.__qaRefusal=result.message;return false;}const next={...save,apprenticeMentorshipV2:result.state};try{localStorage.setItem('mentor-qa',JSON.stringify(next));}catch{return false;}setSave(next);return true;}}/>;}
createRoot(document.getElementById('root')).render(<App/>);`;
const built = await build({ stdin: { contents: fixture, resolveDir: root, loader: 'tsx' }, bundle: true, jsx: 'automatic', minify: true,
  define: { 'process.env.NODE_ENV': '"production"' }, write: false, format: 'esm', platform: 'browser', loader: { '.css': 'local-css' }, outdir: '/tmp/mentorship-ui-memory', logLevel: 'silent' });
const js = built.outputFiles.find(f => f.path.endsWith('.js')).contents, css = built.outputFiles.find(f => f.path.endsWith('.css')).contents;
const artLoaded = new Set(), artMissing = new Set();
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/app.js') { res.writeHead(200, { 'content-type': 'application/javascript' }); res.end(js); return; }
  if (path === '/app.css') { res.writeHead(200, { 'content-type': 'text/css' }); res.end(css); return; }
  if (/^\/game\/assets\/life-paths-v2\/apprentices\/[a-z-]+\.webp$/.test(path)) {
    const file = resolve(root, 'public' + path);
    if (existsSync(file)) { artLoaded.add(path); res.writeHead(200, { 'content-type': 'image/webp' }); res.end(await readFile(file)); return; }
    artMissing.add(path); res.writeHead(404); res.end(); return;
  }
  if (path === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;padding:16px;background:#07110e;color:#dfdfc8;font-family:Arial,sans-serif}</style><link rel="stylesheet" href="/app.css"><div id="root"></div><script type="module" src="/app.js"></script>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ executablePath: process.env.APPRENTICE_QA_BROWSER || (existsSync('/tmp/chromium') ? '/tmp/chromium' : undefined), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [], reports = [];
const url = `http://127.0.0.1:${server.address().port}`;
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 980 } });
  page.on('pageerror', e => errors.push(e.message)); await page.goto(url);
  await page.locator('[data-apprentice-select="apprentice-kaira"]').click();
  assert.equal(await page.locator('[data-apprentice-select]').count(), 20);
  await page.getByLabel('Méthode proposée').selectOption('challenge');
  await page.screenshot({ path: resolve(out, 'desktop-roster.png'), fullPage: true });
  await page.getByRole('button', { name: 'Proposer cet apprentissage', exact: true }).click();
  assert.equal(await page.getByRole('button', { name: 'Commencer l’exercice commun', exact: true }).isDisabled(), true);
  await page.getByRole('button', { name: 'Préparer la chasse du mentor', exact: true }).click();
  assert.equal(await page.evaluate(() => window.__qaPreparedMission), 'desert-sandmaw');
  await page.evaluate(() => window.__qaReturn());
  await page.evaluate(() => { window.__qaFailSave = true; });
  await page.getByRole('button', { name: 'Commencer l’exercice commun', exact: true }).click();
  assert.equal(await page.locator('[data-apprentice-exercise]').count(), 0);
  await page.evaluate(() => { window.__qaFailSave = false; });
  await page.getByRole('button', { name: 'Commencer l’exercice commun', exact: true }).click();
  const field = page.locator('[data-apprentice-exercise]'); await field.waitFor();
  const controls = page.locator('[data-apprentice-field-controls]');
  await page.evaluate(() => { window.__qaFailSave = true; });
  await controls.focus(); await page.keyboard.press('ArrowLeft');
  assert.equal(await field.getAttribute('data-mentor-position'), '1,3');
  await page.evaluate(() => { window.__qaFailSave = false; });
  await page.keyboard.press('ArrowLeft');
  assert.equal(await field.getAttribute('data-mentor-position'), '0,3');
  await page.reload(); await field.waitFor();
  assert.equal(await field.getAttribute('data-mentor-position'), '0,3');
  await controls.focus(); await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: 'Rappeler au signal', exact: true }).click();
  const walls = [{ x: 3, y: 1 }, { x: 3, y: 2 }, { x: 5, y: 3 }];
  const route = (from, to) => { const queue = [{ ...from, actions: [] }], seen = new Set([`${from.x},${from.y}`]); for (let i = 0; i < queue.length; i++) { const p = queue[i]; if (p.x === to.x && p.y === to.y) return p.actions; for (const [action, dx, dy] of [['ArrowUp', 0, -1], ['ArrowRight', 1, 0], ['ArrowDown', 0, 1], ['ArrowLeft', -1, 0]]) { const x = p.x + dx, y = p.y + dy, key = `${x},${y}`; if (seen.has(key) || x < 0 || y < 0 || x >= 9 || y >= 5 || walls.some(w => w.x === x && w.y === y)) continue; seen.add(key); queue.push({ x, y, actions: [...p.actions, action] }); } } throw Error('unreachable authored target'); };
  const readPoint = async name => { const [x, y] = (await field.getAttribute(name)).split(',').map(Number); return { x, y }; };
  const stateAt = async () => ({ mentor: await field.getAttribute('data-mentor-position'), pupil: await field.getAttribute('data-pupil-position'), stamina: Number(await field.getAttribute('data-stamina')), objective: Number(await field.getAttribute('data-objective')) });
  reports.push({ name: 'durable input and reload', ...(await stateAt()) });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'mobile layout stays within the viewport');
  await field.screenshot({ path: resolve(out, 'mobile-exercise.png') });
  await page.setViewportSize({ width: 1360, height: 980 });
  for (const target of [{ x: 6, y: 1 }, { x: 7, y: 3 }, { x: 1, y: 3 }]) {
    for (const action of route(await readPoint('data-mentor-position'), target)) {
      await controls.focus(); await page.keyboard.press(action);
      while (Number(await field.getAttribute('data-stamina')) < 2) await page.getByRole('button', { name: 'Reprendre le souffle', exact: true }).click();
      if (Number(await field.getAttribute('data-cover')) === 0) await page.getByRole('button', { name: 'Couvrir le passage', exact: true }).click();
      const call = page.getByRole('button', { name: 'Rappeler au signal', exact: true }); if (await call.isEnabled()) await call.click();
    }
    if (Number(await field.getAttribute('data-objective')) < 2) {
      await page.getByRole('button', { name: 'Observer et transmettre', exact: true }).click();
      await page.getByRole('button', { name: 'Laisser avancer', exact: true }).click();
    }
  }
  await page.getByRole('button', { name: 'Conclure le retour', exact: true }).click();
  assert.equal(await field.getAttribute('data-phase'), 'complete');
  await field.screenshot({ path: resolve(out, 'desktop-return.png') });
  assert.equal(await page.locator('[data-completed="true"]').count(), 0, 'extraction alone does not write a teaching receipt');
  await page.reload(); await field.waitFor(); assert.equal(await field.getAttribute('data-phase'), 'complete');
  await page.getByRole('button', { name: 'Consigner l’enseignement et le retour', exact: true }).click();
  assert.equal(await page.locator('[data-apprentice-exercise]').count(), 0);
  assert.equal(await page.locator('[data-completed="true"]').count(), 1);
  assert.equal(await page.getByRole('button', { name: 'Commencer l’exercice commun', exact: true }).isDisabled(), true);
  await page.getByRole('button', { name: 'Suspendre cet accord', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmer la suspension', exact: true }).click();
  assert.equal(await page.locator('[data-completed="true"]').count(), 1, 'release preserves the earned lesson');
  await page.getByRole('button', { name: 'Reprendre cet accord conservé', exact: true }).click();
  assert.equal(await page.locator('[data-completed="true"]').count(), 1);
  reports.push({ name: 'one real UI exercise, separate durable debrief, released agreement resumed', passed: true });
  assert.deepEqual(errors, []);
  const files = ['app/game/systems/apprenticeRosterV2.ts', 'app/game/systems/apprenticeMentorshipV2.ts', 'app/game/ApprenticeMentorshipPanelV2.tsx', 'app/game/ApprenticeMentorshipPanelV2.module.css'];
  const hashes = Object.fromEntries(await Promise.all(files.map(async file => [file, createHash('sha256').update(await readFile(resolve(root, file))).digest('hex')])));
  const report = { scope: 'Actual apprentice React panel and production reducers; synthetic initial campaign report; no native HuntCanvas or full GameClient claim',
    reports, errors, artLoaded: [...artLoaded], artMissing: [...artMissing], sourceSha256: hashes };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
