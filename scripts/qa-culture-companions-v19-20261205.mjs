/** Real preparation panel and campaign persistence. Prior hunts are declared
 * synthetic receipts through production callbacks; navigation jumps to real
 * station coordinates. No full ship movement or animal animation is claimed. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'outputs/qa-culture-v19-20261205/voices/browser');
const sources = ['app/game/CompanionResidencePanel.tsx', 'app/game/CompanionResidencePanel.module.css',
  'app/game/systems/companionResidence.ts', 'app/game/systems/houndKennelV147.ts',
  'app/game/systems/huntingHoundsV147.ts', 'app/game/systems/shipInterior25d.ts',
  'app/game/systems/clanShipDocking.ts', 'app/game/save.ts', 'app/game/data.ts',
  'scripts/qa-culture-companions-v19-20261205.mjs'];
const hashes = async () => Object.fromEntries(await Promise.all(sources.map(async file =>
  [file, createHash('sha256').update(await fs.readFile(path.join(root, file))).digest('hex')])));
const report = {
  scope: 'Real CompanionResidencePanel, production residence commands, writer and reload parser. Personal-ship station fixture at 1100 and 390 px. Prerequisite hunts are synthetic callback results; station navigation jumps to authored service coordinates. No full ship gameplay or artistic validation.',
  startedAt: new Date().toISOString(), passed: false, checks: [], errors: [], missingAssets: [], screenshots: [],
  sourceSha256: await hashes(),
};
await fs.mkdir(output, { recursive: true });

const entry = `
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import CompanionResidencePanel from './app/game/CompanionResidencePanel';
import { MISSIONS, MISSION_BY_ID } from './app/game/data';
import { defaultSave, applyMissionResult, loadSaveWithStatus, replaceSaveWithStatus, writeSaveWithStatus } from './app/game/save';
import { createClanShipDockingState, actClanShipDocking } from './app/game/systems/clanShipDocking';
import { SHIP_INTERIOR_25D_ROOMS } from './app/game/systems/shipInterior25d';
import { actCompanionResidence, companionRecruitmentDefinition, bindCompanionResidenceMission,
  settleCompanionResidenceMission, companionResidencePresence } from './app/game/systems/companionResidence';
import { residentKennelAdmissionsV147 } from './app/game/systems/houndKennelV147';

const owner = '2026-12-05T00:19:00.000Z', shipId = 'classic-predator-spaceship';
const key = 'qa-culture-companions-v19', stationKey = key + ':station';
let rejectWrite = false;
const storage = {
  getItem: item => localStorage.getItem(item), removeItem: item => localStorage.removeItem(item),
  setItem: (item, value) => { if (rejectWrite && item === key) { rejectWrite = false; throw Error('QA refused primary campaign write'); } localStorage.setItem(item, value); },
  clear: () => localStorage.clear(), key: index => localStorage.key(index), get length() { return localStorage.length; }
};
const observationAt = roomId => ({site:'personal', roomId, ...SHIP_INTERIOR_25D_ROOMS[roomId].station.approach});
const contextFor = (save, observation) => ({save, active:true, site:'personal', selectedShipId:shipId, ownedShipIds:[shipId], observation});
function prepare(save, command, roomId = 'clan-archives') {
  const result = actCompanionResidence({...command, ownerCreatedAt:owner, expectedRevision:save.companionResidence?.revision ?? 0}, contextFor(save, observationAt(roomId)));
  if (!result.accepted) throw Error(command.type + ': ' + result.message);
  return result.changed ? {...save, companionResidence:result.state, profile:{...save.profile, clanMarks:result.clanMarks},
    ...(result.expeditionRoster ? {expeditionRoster:result.expeditionRoster} : {})} : save;
}
function syntheticResult(missionId) {
  const mission = MISSION_BY_ID[missionId];
  return {missionId, difficultyId:'hunter', outcome:'success', score:80, scans:3, elapsedSeconds:240,
    completedObjectiveIds:mission.objectives.filter(item => item.required || item.kind === 'extract').map(item => item.id),
    honorEvents:[], trophyQuality:'elite', trophyClaims:[{id:missionId + '-companion-qa', definitionId:mission.trophy.id,
      targetName:mission.targetName, targetKind:mission.targetKind, partId:mission.trophy.partId, condition:'pristine', quality:'elite'}],
    kills:3, secondWindUsed:false, completedAt:'2026-12-05T00:20:00.000Z'};
}
function seed() {
  let save = defaultSave(owner); save.profile.clanMarks = 1200; save.profile.hunterName = 'QA culture · compagnons';
  for (const mission of MISSIONS) save = applyMissionResult(save, syntheticResult(mission.id));
  let docking = createClanShipDockingState(owner, shipId);
  for (const type of ['approach','dock']) {
    const result = actClanShipDocking(docking, {type}, {ownerCreatedAt:owner, personalShipId:shipId});
    if (!result.accepted) throw Error(result.message); docking = result.state;
  }
  save = {...save, clanShipDocking:docking};
  save = prepare(save, {type:'discover'});
  for (const id of ['silex','rhazor']) {
    save = prepare(save, {type:'accept-contact',id});
    const missionId = companionRecruitmentDefinition(id).missionId, encounterRun = save.missionProgress[missionId].attempts;
    const binding = {ownerCreatedAt:owner, missionId, encounterRun, shipId, insertion:{version:1,method:'ship',team:'solo'}};
    const bound = bindCompanionResidenceMission(save, binding);
    if (!bound.accepted) throw Error(bound.message);
    const before = {...save, companionResidence:bound.state}, result = syntheticResult(missionId);
    const progressed = applyMissionResult(before, result);
    const settled = settleCompanionResidenceMission(before, progressed, result, {ownerSaveCreatedAt:owner,missionId,encounterRun});
    if (!settled.accepted) throw Error(settled.message);
    save = {...progressed, companionResidence:settled.state};
  }
  return save;
}
const loaded = loadSaveWithStatus(storage, key);
let initial = loaded.save;
if (!loaded.loaded) {
  const replaced = replaceSaveWithStatus(seed(), storage, key);
  if (!replaced.persisted) throw Error(replaced.failure); initial = replaced.save;
}
function Fixture() {
  const [save,setSave] = useState(initial), live = useRef(save); live.current = save;
  const [station,setStation] = useState(sessionStorage.getItem(stationKey) ?? 'clan-archives');
  window.rejectCompanionWrite = () => { rejectWrite = true; };
  window.readCompanionFixture = () => ({residence:live.current.companionResidence, hounds:live.current.houndsV147 ?? null,
    expedition:live.current.expeditionRoster ?? null, marks:live.current.profile.clanMarks,
    present:companionResidencePresence(live.current, {kind:'personal',shipId}),
    admissions:residentKennelAdmissionsV147(live.current, shipId)});
  const onAction = (action, observation) => {
    const current = live.current, result = actCompanionResidence(action, contextFor(current, observation));
    if (!result.accepted) return false;
    if (!result.changed) return true;
    const next = {...current, companionResidence:result.state, profile:{...current.profile,clanMarks:result.clanMarks},
      ...(result.expeditionRoster ? {expeditionRoster:result.expeditionRoster} : {})};
    const written = writeSaveWithStatus(next, storage, key);
    if (!written.persisted) return false;
    live.current = written.save; setSave(written.save); return true;
  };
  return <main><aside data-qa-fixture>Fixture de vérification : préparatifs au poste personnel. Les chasses préalables sont des résultats de test ; le panneau et la sauvegarde sont ceux du jeu.</aside>
    <CompanionResidencePanel controlled={{save,selectedShipId:shipId,ownedShipIds:[shipId],onAction}}
      site="personal" suspended={false} stationId={station} observe={() => observationAt(station)}
      onNavigate={roomId => {sessionStorage.setItem(stationKey,roomId);setStation(roomId);}}/></main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
`;
const bundle = await build({external:['/game/*'], absWorkingDir: root,
  stdin: { contents: entry, resolveDir: root, loader: 'tsx', sourcefile: 'culture-companions-v19-fixture.tsx' },
  outfile: 'culture-companions-v19.js', bundle: true, write: false, format: 'esm', platform: 'browser', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"development"' }, logLevel: 'silent' });
const generated = new Map(bundle.outputFiles.map(file => [path.basename(file.path), file.contents]));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/culture-companions-v19.css"><style>body{margin:0;background:#081114;color:#dbe8df;font:16px sans-serif}main{box-sizing:border-box;width:100%;max-width:1040px;padding:12px;margin:auto}aside{font-size:12px;line-height:1.6;color:#adc0b8;padding:8px}button{font:inherit}</style><div id="root"></div><script type="module" src="/culture-companions-v19.js"></script></html>';
const server = http.createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname === '/') { res.setHeader('content-type', 'text/html'); return res.end(html); }
    if (pathname === '/favicon.ico') { res.statusCode = 204; return res.end(); }
    const name = pathname.slice(1);
    if (generated.has(name)) { res.setHeader('content-type', name.endsWith('.css') ? 'text/css' : 'text/javascript'); return res.end(generated.get(name)); }
    const file = path.resolve(root, 'public', '.' + pathname);
    if (!file.startsWith(path.resolve(root, 'public') + path.sep)) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', file.endsWith('.svg') ? 'image/svg+xml' : file.endsWith('.png') ? 'image/png' : 'application/octet-stream');
    return res.end(await fs.readFile(file));
  } catch { res.statusCode = 404; res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE ?? '/tmp/chromium', headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  report.browserVersion = browser.version();
  for (const width of [1100, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, hasTouch: width === 390, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push({ width, message: error.message }));
    page.on('response', response => { if (response.status() >= 400) report.missingAssets.push({ width, status: response.status(), url: response.url() }); });
    const check = label => report.checks.push({ width, label, passed: true });
    const activate = locator => width === 390 ? locator.tap() : locator.click();
    const read = () => page.evaluate(() => window.readCompanionFixture());
    const contact = (state, id) => state.residence.contacts.find(entry => entry.id === id);
    const open = async () => { const panel = page.locator('[data-companion-residence-panel]'); await panel.waitFor(); await activate(panel.locator(':scope > summary')); await page.locator('[data-companion-contact="silex"]').waitFor(); };
    const reload = async () => { await page.reload(); await open(); };
    const noAnimal = async baseline => {
      const state = await read(); assert.deepEqual(state.present, []); assert.deepEqual(state.admissions, []);
      assert.deepEqual(state.residence.members, []); assert.deepEqual(state.hounds, baseline.hounds);
      assert.deepEqual(state.expedition, baseline.expedition); assert.equal(state.marks, baseline.marks);
      assert.equal(await page.locator('[data-companion-avatar]').count(), 0);
    };
    await page.goto('http://127.0.0.1:' + server.address().port); await open();
    const baseline = await read();
    for (const id of ['silex', 'rhazor']) {
      assert.equal(contact(baseline, id).stage, 'proven'); assert.equal(contact(baseline, id).step, 0);
      assert.match(await page.locator('[data-companion-preparation-context="' + id + '"]').innerText(), /reste.*refuge/);
    }
    await noAnimal(baseline); check('Preparation context identifies the refuge; no animal or kennel admission exists aboard');

    const silex = page.locator('[data-companion-contact="silex"]');
    const exam = page.locator('[data-companion-choice="silex:rehabilitation:quiet-exam"]');
    assert.equal(await exam.isDisabled(), true);
    await activate(silex.getByRole('button', { name: /^Rejoindre / }));
    assert.equal(await exam.isEnabled(), true); check('The panel requires the real medical station before accepting preparation');
    await activate(page.locator('[data-companion-choice="silex:rehabilitation:arena-collar"]'));
    assert.equal(contact(await read(), 'silex').step, 0);
    assert.match(await page.getByRole('status').innerText(), /collier imposerait/); check('Refused restraint leaves the plan untouched without an invented animal reaction');
    await page.evaluate(() => window.rejectCompanionWrite()); await activate(exam);
    assert.deepEqual(await read(), baseline);
    assert.match(await page.getByRole('status').innerText(), /campagne n’a pas confirmé/);
    await reload(); assert.deepEqual(await read(), baseline); check('A refused write and reload retain the last confirmed preparation and facts');
    if (width === 1100) {
      const file = '1100-silex-preparation.png'; await silex.screenshot({ path: path.join(output, file) });
      report.screenshots.push({ file, viewport: { width, height: 1000 }, crop: 'Native Silex contact card after refused write and reload' });
    }
    await activate(exam);
    assert.equal(contact(await read(), 'silex').step, 1);
    await reload(); assert.equal(contact(await read(), 'silex').step, 1);
    assert.deepEqual(contact(await read(), 'silex').proof, contact(baseline, 'silex').proof);
    await activate(silex.getByRole('button', { name: /^Rejoindre / }));
    await activate(page.locator('[data-companion-choice="silex:passage:clear-exit"]'));
    assert.match(await page.getByRole('status').innerText(), /rappel reste à éprouver/);
    await noAnimal(baseline); check('Silex accepts both preparations while recall remains untested and no treatment is created');

    const rhazor = page.locator('[data-companion-contact="rhazor"]');
    for (const [step, choice] of [['pack-signs', 'leave-corridor'], ['pack-care', 'release-care'], ['pack-recall', 'protected-retreat']]) {
      await activate(rhazor.getByRole('button', { name: /^Rejoindre / }));
      if (step === 'pack-recall') {
        await reload(); assert.equal(contact(await read(), 'rhazor').step, 2);
        assert.match(await page.locator('[data-companion-preparation-context="rhazor"]').innerText(), /reste.*refuge/);
        if (width === 390) {
          const file = '390-rhazor-preparation.png'; await rhazor.screenshot({ path: path.join(output, file) });
          report.screenshots.push({ file, viewport: { width, height: 1000 }, crop: 'Native Rhazor final preparation card after two confirmed plans and reload' });
        }
      }
      await activate(page.locator('[data-companion-choice="rhazor:' + step + ':' + choice + '"]'));
    }
    assert.match(await page.getByRole('status').innerText(), /restera à vérifier comment Rhazor y répond/);
    await noAnimal(baseline); check('Rhazor accepts the approach, care plan and recall plan without simulated obedience or transported young');
    await reload();
    const final = await read();
    for (const [id, steps] of [['silex', 2], ['rhazor', 3]]) {
      assert.equal(contact(final, id).stage, 'proven'); assert.equal(contact(final, id).step, steps);
      assert.deepEqual(contact(final, id).proof, contact(baseline, id).proof);
      assert.equal(await page.locator('[data-companion-action="recruit:' + id + '"]').isEnabled(), false, 'the archive agreement is still required');
    }
    await noAnimal(baseline); check('Reload preserves both complete plans and their original hunt receipts; agreement and installation remain separate');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false); check('No horizontal overflow at the tested width');
    await context.close();
  }
  assert.deepEqual(report.errors, []); assert.deepEqual(report.missingAssets, []);
  report.sourceSha256After = await hashes(); assert.deepEqual(report.sourceSha256After, report.sourceSha256, 'critical production sources stay stable during the run');
  report.passed = true;
} finally {
  report.finishedAt = new Date().toISOString(); await fs.writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  if (browser) await browser.close(); await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, screenshots: report.screenshots.map(item => item.file), errors: report.errors, missingAssets: report.missingAssets }, null, 2));
