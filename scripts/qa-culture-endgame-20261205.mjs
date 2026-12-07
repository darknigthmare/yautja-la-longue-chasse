/** Component recipe: prerequisite rank, world visits and one completed hunt are explicit fixtures.
 * The reserve capture, civilian choices, persistence, failed write and keyboard/touch controls are played.
 * This does not claim a campaign playthrough or artistic validation. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'outputs/qa-culture-continuation-20261205/endgame');
const sources = ['app/game/systems/endgameV213.ts', 'app/game/systems/earthFieldHunts.ts',
  'app/game/EndgamePanelV213.tsx', 'app/game/EarthDuelSceneV208.tsx', 'app/game/save.ts',
  'scripts/qa-culture-endgame-20261205.mjs'];
const report = { scope: 'Real EndgamePanel/EarthDuelScene, real encounter reducer and campaign writer/parser. Synthetic eligibility and prior mission; no HuntCanvas gameplay.',
  startedAt: new Date().toISOString(), passed: false, checks: [], errors: [], missingAssets: [], screenshots: [],
  sourceSha256: Object.fromEntries(await Promise.all(sources.map(async file => [file, createHash('sha256').update(await fs.readFile(path.join(root, file))).digest('hex')]))),
};
await fs.mkdir(output, { recursive: true });
const entry = `
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import EndgamePanel from './app/game/EndgamePanelV213';
import { actEndgameV213, emptyEndgameV213 } from './app/game/systems/endgameV213';
import { defaultSave, loadSaveWithStatus, writeSaveWithStatus, replaceSaveWithStatus } from './app/game/save';
const owner = '2026-12-05T00:00:00.000Z', key = 'qa-culture-endgame';
const ctx = { owner, clanLeader: true, reserveCeded: true, longMemory: false, successor: false,
  huntedOrigins: ['Terre','Naraka-Delta'], huntCompletions: {'swamp-hydra':1} };
let rejectWrite = false;
const storage = {
  getItem: key => localStorage.getItem(key), removeItem: key => localStorage.removeItem(key),
  setItem: (item, value) => { if (rejectWrite && item === key) { rejectWrite = false; throw Error('QA refused primary write'); } localStorage.setItem(item,value); },
  clear: () => localStorage.clear(), key: index => localStorage.key(index), get length() { return localStorage.length; }
};
const loaded = loadSaveWithStatus(storage, key);
let initial = loaded.save;
if (!loaded.loaded) { initial = defaultSave(owner); initial.profile.hunterName = 'QA culture'; initial.endgameV213 = emptyEndgameV213(owner);
  const seeded = replaceSaveWithStatus(initial, storage, key); if (!seeded.persisted) throw Error(seeded.failure); initial = seeded.save; }
function Fixture() {
  const [save,setSave] = useState(initial), live = useRef(save); live.current = save;
  window.readCultureFixture = () => live.current.endgameV213;
  window.rejectCultureWrite = () => { rejectWrite = true; };
  window.prepareCivilianArena = () => { const current = live.current; const endgameV213 = { ...emptyEndgameV213(owner), reserve: ['civilian'], arenaHunts: 4, warlord: true,
      held: {'roche-voilee':3,dorsale:3,moraine:3} };
    const result = replaceSaveWithStatus({...current,endgameV213}, storage, key); if (!result.persisted) throw Error(result.failure); setSave(result.save); };
  const onCommand = command => {
    const current = live.current, result = actEndgameV213(current.endgameV213, command, ctx);
    if (!result.ok) return result;
    const committed = writeSaveWithStatus({...current,endgameV213:result.state}, storage, key);
    if (!committed.persisted) return {ok:false,message:'Écriture refusée. Le dernier état confirmé est conservé.'};
    setSave(committed.save); return {ok:true,message:result.message};
  };
  return <main><EndgamePanel state={save.endgameV213} ctx={ctx} disabled={false} onCommand={onCommand}/></main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
`;
const bundle = await build({external:['/game/*'], absWorkingDir: root, stdin: { contents: entry, resolveDir: root, loader: 'tsx', sourcefile: 'culture-endgame-fixture.tsx' },
  outfile: 'culture-endgame.js', bundle: true, write: false, format: 'esm', platform: 'browser', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"development"' }, logLevel: 'silent' });
const generated = new Map(bundle.outputFiles.map(file => [path.basename(file.path), file.contents]));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/culture-endgame.css"><style>body{margin:0;background:#050b0e;color:#e8dcc5;font:16px sans-serif}main{max-width:1000px;margin:auto}button{font:inherit}</style><div id="root"></div><script type="module" src="/culture-endgame.js"></script></html>';
const server = http.createServer(async (req,res) => {
  try {
    const pathname = new URL(req.url,'http://127.0.0.1').pathname;
    if (pathname === '/') { res.setHeader('content-type','text/html'); return res.end(html); }
    if (pathname === '/favicon.ico') { res.statusCode = 204; return res.end(); }
    const name = pathname.slice(1);
    if (generated.has(name)) { res.setHeader('content-type', name.endsWith('.css')?'text/css':'text/javascript'); return res.end(generated.get(name)); }
    const file = path.resolve(root,'public','.'+pathname);
    if (!file.startsWith(path.resolve(root,'public')+path.sep)) {res.statusCode=404; return res.end();}
    const bytes=await fs.readFile(file); res.setHeader('content-type', file.endsWith('.webp')?'image/webp':file.endsWith('.png')?'image/png':'application/octet-stream'); return res.end(bytes);
  } catch {res.statusCode=404;res.end();}
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE ?? '/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  report.browserVersion=browser.version();
  const url='http://127.0.0.1:'+server.address().port;
  for (const width of [1100,390]) {
    const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===390,reducedMotion:'reduce'}),page=await context.newPage();
    page.on('pageerror',error=>report.errors.push({width,message:error.message}));
    page.on('response',response=>{if(response.status()>=400)report.missingAssets.push({width,status:response.status(),url:response.url()});});
    const activate = locator => width===390?locator.tap():locator.click();
    const read=()=>page.evaluate(()=>window.readCultureFixture());
    const check=label=>report.checks.push({width,label,passed:true});
    await page.goto(url);await page.locator('[data-endgame-v213]').waitFor();
    await activate(page.getByRole('button',{name:/Traquer au filet · Jeune hydre/}));
    assert.deepEqual((await read()).hold,[]);check('A prior success starts a capture; it creates no captive');
    for (let turn=0;turn<8;turn++) {
      const state=await read();assert.equal(state.capture.view.phase,'duel');
      const action=turn%2===1?'Lancer et tendre le filet':['Détourner la charge','Feinter la garde','Couper la fuite','Détourner la charge'][turn/2];
      if(width===1100&&turn%2===1) {await page.locator('h3').click();await page.keyboard.press('f');}
      else await activate(page.getByRole('button',{name:action,exact:true}));
      if(turn===3) {await page.reload();await page.locator('[data-endgame-encounter="capture"]').waitFor();assert.equal((await read()).capture.view.targetHealth,2);check('Mid-capture reload preserves the net encounter and source mission');}
    }
    assert.equal((await read()).capture.view.phase,'decision');
    assert.equal(await page.locator('[data-earth-duel-net]').count(),1);
    await page.locator('h3').click();await page.keyboard.press('e');
    assert.equal((await read()).capture.view.phase,'decision');assert.deepEqual((await read()).hold,[]);check('E cannot finish a live capture');
    const capture=page.getByRole('button',{name:'Assurer le filet et embarquer vivant',exact:true});
    await page.evaluate(()=>window.rejectCultureWrite());await activate(capture);
    assert.equal((await read()).capture.view.phase,'decision');assert.deepEqual((await read()).hold,[]);
    assert.match(await page.locator('section').innerText(),/Écriture refusée/);check('Refused storage write does not announce or grant a captive');
    const screenshot=width+'-live-net.png';await page.locator('[data-endgame-encounter="capture"]').screenshot({path:path.join(output,screenshot)});report.screenshots.push(screenshot);
    await activate(capture);assert.deepEqual((await read()).hold,['mire-hydra-young']);assert.equal((await read()).huntCaptures['swamp-hydra'],1);
    await page.reload();await page.locator('[data-endgame-v213]').waitFor();assert.deepEqual((await read()).hold,['mire-hydra-young']);check('Confirmed live captive survives real writer/parser reload');
    await activate(page.getByRole('button',{name:'Lâcher Jeune hydre de vase dans la réserve',exact:true}));
    assert.deepEqual((await read()).reserve,['mire-hydra-young']);
    await page.evaluate(()=>window.prepareCivilianArena());await activate(page.getByRole('button',{name:'Lâcher Civil désarmé dans l’arène',exact:true}));
    assert.equal((await read()).arena.view.phase,'decision');
    assert.equal(await page.getByRole('button',{name:'Frapper à la lame',exact:true}).count(),0);
    assert.equal(await page.getByRole('img',{name:'Civil désarmé ne porte aucune arme ; aucun combat n’a eu lieu',exact:true}).count(),1);
    const shot=width+'-unarmed-choice.png';await page.locator('[data-endgame-encounter="arena"]').screenshot({path:path.join(output,shot)});report.screenshots.push(shot);
    if(width===1100) {await page.locator('h3').click();await page.keyboard.press('x');assert.equal((await read()).dishonor,0);check('Keyboard mercy frees an unarmed captive without a fabricated victory');}
    else {await activate(page.getByRole('button',{name:'Tuer une personne sans défense',exact:true}));assert.equal((await read()).dishonor,1);check('Explicit harmful choice is recorded without hunting prestige');}
    assert.equal((await read()).arenaHunts,4);assert.deepEqual((await read()).reserve,[]);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);check('No horizontal overflow');
    await page.reload();await page.locator('[data-endgame-v213]').waitFor();assert.equal((await read()).arenaHunts,4);check('Historical victories are preserved without adding the civilian');
    await context.close();
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.missingAssets,[]);report.passed=true;
} finally {
  report.finishedAt=new Date().toISOString();await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));
}
console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,screenshots:report.screenshots,errors:report.errors,missingAssets:report.missingAssets},null,2));
