import { attachGameClientPlanetaryWriteV1 } from './helpers/game-client-planetary-write-v1.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

// Execute the actual GameClient callbacks and the component's departure/report
// controls. Only Storage, React setters and navigation are fixtures. Reports
// and the unlocked memory prehistory are test data, not gameplay completion proof.
const qa = homeworldSceneSsrV78();
const saves = qa.load('app/game/save.ts');
const campaign = qa.load('app/game/systems/amengiCampaignV1.ts');
const native = qa.load('app/game/systems/amengiNativeHuntV1.ts');
const kit = qa.load('app/game/systems/amengiPlayerKitV1.ts');
const identityV3 = qa.load('app/game/systems/hunterAppearanceIdentityV3.ts');
const medical = qa.load('app/game/systems/amengiPlayerMedicalV1.ts');
const activities = qa.load('app/game/systems/lifeActivitiesV2.ts');
const { activeWarpPrototypeSearchV10 } = qa.load('app/game/systems/warpPrototypeSearchCampaignV10.ts');
const saveReferences = qa.load('app/game/systems/mimicrySaveReferencesV276.ts');
const base = qa.load('app/game/systems/badlandsBaseIntegrationV1.ts');
const world = qa.load('app/game/systems/homeworldWorldV77.ts');
const tribunal = qa.load('app/game/systems/honorTribunalV147.ts');
const chronology = qa.load('app/game/systems/galacticChronologyV1.ts');
const rescue = Object.assign({}, ...['spaceRescuePresenceR1EE', 'spaceRescuePresenceR1EF',
  'spaceRescueRecoveryPresenceR1EH'].map(name => qa.load(`app/game/systems/${name}.ts`)));
const OWNER = '2026-12-09T08:00:00.000Z', P01 = 'AME-P-M01', A01 = 'AME-A-M01';
const clone = value => JSON.parse(JSON.stringify(value));
function ast(file) {
  return ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
const clientAst = ast('app/game/GameClient.tsx'), hostAst = ast('app/game/AmengiCampaignV1.tsx');
function unique(root, predicate, label) {
  const matches = [];
  const visit = node => { if (predicate(node)) matches.push(node); ts.forEachChild(node, visit); };
  visit(root); assert.equal(matches.length, 1, `one actual ${label}`); return matches[0];
}
function variable(root, name) {
  const node = unique(root, n => ts.isVariableDeclaration(n) && n.name.getText(root) === name, name);
  return ts.isCallExpression(node.initializer) && node.initializer.expression.getText(root) === 'useCallback'
    ? node.initializer.arguments[0] : node.initializer;
}
function attribute(root, element, name) {
  const tag = unique(root, n => (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) && element(n), name);
  const attr = tag.attributes.properties.find(n => ts.isJsxAttribute(n) && n.name.getText(root) === name);
  assert.ok(attr && ts.isJsxExpression(attr.initializer) && attr.initializer.expression, `actual ${name} expression`);
  return attr.initializer.expression;
}
function execute(node, root, environment, statement = false) {
  attachGameClientPlanetaryWriteV1(environment);

  const compiled = ts.transpileModule(statement ? `return () => {${node.getText(root)}};` : `return (${node.getText(root)});`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  });
  return new Function(...Object.keys(environment), compiled.outputText)(...Object.values(environment));
}
const entryNode = variable(clientAst, 'startAmengiCampaignV1');
const persistNode = variable(clientAst, 'persistSocialProgress');
const goNode = variable(clientAst, 'go');
const captureTrackerNode = variable(clientAst, 'trackReserveCaptureWriteV1');
const captureChangeNode = unique(clientAst, n => ts.isFunctionDeclaration(n) &&
  n.name?.text === 'reserveIntakeStateChangedV1', 'capture intake change detector');
const reserveIntakeStateChangedV1 = execute(captureChangeNode, clientAst, {});
const rescueNode = unique(clientAst, n => ts.isFunctionDeclaration(n) && n.name?.text === 'rescuePhysicalActivityRefusalR1EE', 'physical rescue guard');
const beginNode = attribute(clientAst, n => n.tagName.getText(clientAst) === 'AmengiCampaignV1', 'onBegin');
const reportNode = attribute(clientAst, n => n.tagName.getText(clientAst) === 'AmengiCampaignV1', 'onReport');
const exitNode = attribute(clientAst, n => n.tagName.getText(clientAst) === 'AmengiCampaignV1', 'onExit');
const hydrationNode = unique(clientAst, n => ts.isIfStatement(n) &&
  n.expression.getText(clientAst).startsWith('loadedSave.amengiCampaignV1?.activeRun'), 'Amengi hydration block');
const startNode = variable(hostAst, 'start');
const conserveNode = attribute(hostAst, n => n.attributes.properties.some(a =>
  ts.isJsxAttribute(a) && a.name.getText(hostAst) === 'data-amengi-report'), 'onClick');

function report(active, outcome = 'success') {
  return { missionId: 'desert-sandmaw', difficultyId: 'hunter', outcome, score: 0,
    elapsedSeconds: 30, kills: 2, scans: 1, honorEvents: [], trophyQuality: null,
    trophyClaims: [], secondWindUsed: false,
    completedAt: new Date(Date.parse(active.startedAt) + 30_000).toISOString(),
    completedObjectiveIds: campaign.amengiCampaignMissionV1(active.missionKey).runtimeObjectives
      .filter(o => outcome === 'success' || o.kind !== 'extract').map(o => o.id) };
}
function initial(memory = false) {
  const save = saves.defaultSave(OWNER);
  save.profile = { ...save.profile, rankId: 'blooded', acquiredRankIdV166: 'blooded', honor: 300, clanMarks: 37 };
  save.settings.masterVolume = .3;
  const point = world.HOMEWORLD_POINTS_V77.find(item => item.regionId === 'glass-desert');
  const offset = [[0, 0], [-60, 0], [60, 0], [0, -60], [0, 60]].find(([x, y]) =>
    world.homeworldWalkableV77(point.levelId, { x: point.x + x, y: point.y + y }));
  assert.ok(offset);
  save.homeworld.locationV77 = { version: 1, layoutRevision: 1, ownerCreatedAt: OWNER,
    levelId: point.levelId, exterior: { x: point.x + offset[0], y: point.y + offset[1] }, interiorId: null, local: null };
  if (memory) for (let index = 1; index <= 7; index++) {
    const id = `AME-P-M${String(index).padStart(2, '0')}`;
    const runId = campaign.amengiNextRunIdV1(save.amengiCampaignV1, OWNER, id);
    const started = campaign.beginAmengiMissionV1(save.amengiCampaignV1, OWNER, id, runId,
      new Date(Date.parse(OWNER) + index * 60_000).toISOString());
    save.amengiCampaignV1 = campaign.recordAmengiMissionReportV1(started, OWNER, runId, report(started.activeRun));
    assert.ok(save.amengiCampaignV1);
  }
  return save;
}
function client(save = initial()) {
  const bytes = new Map(), writes = [], events = [], toasts = [], published = [];
  const disk = { quota: false, uncertain: false, denyRead: false,
    get length() { return bytes.size; }, key: i => [...bytes.keys()][i] ?? null,
    getItem(key) { if (key === saves.SAVE_STORAGE_KEY && this.denyRead) { this.denyRead = false; throw Error('readback'); } return bytes.get(key) ?? null; },
    setItem(key, value) {
      if (key === saves.SAVE_STORAGE_KEY && this.quota) throw new DOMException('full', 'QuotaExceededError');
      bytes.set(key, value);
      if (key === saves.SAVE_STORAGE_KEY) {
        writes.push(JSON.parse(value)); events.push('storage-write');
        if (this.uncertain) { this.uncertain = false; this.denyRead = true; }
      }
    }, removeItem: key => bytes.delete(key),
  };
  const written = saves.writeSaveWithStatus(save, disk); assert.equal(written.persisted, true, written.failure);
  writes.length = 0; events.length = 0;
  const env = { ...campaign, ...base, ...rescue, ...chronology, ...medical, ...activities, ...saveReferences,
    activeWarpPrototypeSearchV10,
    tribunalAccessV147: tribunal.tribunalAccessV147,
    saveRef: { current: written.save }, sessionAliveRef: { current: true }, entry: { ownerCreatedAt: OWNER },
    screen: 'homeworld', hubLocation: 'homeworld', amengiCampaignOriginV1: 'homeworld',
    badlandsNativeReturnV1: 'homeworld', stationReturnScreen: 'homeworld', badlandsNativePlayingV1: false,
    settingsOpen: false, archiveTransferBusy: false, archiveRecoveryIssue: null, campaignSaveBusy: false,
    regionHuntV1: null, resumableHunt: null, activeHuntSessionRef: { current: null },
    pendingTrophyCommitRef: { current: null }, pendingTerminalRunRef: { current: null }, pendingSocialWriteRef: { current: null },
    mimicryWriteAttemptRefV276: { current: null },
    reserveCapturePendingUpdateRefV1: { current: null }, reserveCaptureWritePendingV1: false,
    reserveIntakeStateChangedV1,
    setReserveCaptureWritePendingV1: pending => { env.reserveCaptureWritePendingV1 = pending; },
    writeSaveWithStatus: next => saves.writeSaveWithStatus(next, disk),
    reconcileSaveWrite: (attempt, owner) => saves.reconcileSaveWrite(attempt, owner, disk),
    setSave: next => { published.push(next); events.push('publish'); },
    setSaveFailure: failure => { env.saveFailure = failure; }, setToast: message => toasts.push(message),
    setAmengiCampaignOriginV1: origin => { env.amengiCampaignOriginV1 = origin; },
    setHubLocation: hub => { env.hubLocation = hub; },
    setBadlandsNativeReturnV1: origin => { env.badlandsNativeReturnV1 = origin; },
    setStationReturnScreen: screen => { env.stationReturnScreen = screen; },
    setNewGamePhase: phase => { env.newGamePhase = phase; },
    setBadlandsNativePlayingV1: playing => { env.badlandsNativePlayingV1 = playing; events.push(`playing:${playing}`); },
    setScreen: screen => { env.screen = screen; events.push(`screen:${screen}`); },
    go: next => { env.screen = next; events.push(`navigate:${next}`); },
  };
  env.rescuePhysicalActivityRefusalR1EE = execute(rescueNode, clientAst, env);
  env.trackReserveCaptureWriteV1 = execute(captureTrackerNode, clientAst, env);
  env.reconcileMimicryAttemptV276 = execute(variable(clientAst, 'reconcileMimicryAttemptV276'), clientAst, env);
  env.writeCampaignAfterMimicryV276 = execute(variable(clientAst, 'writeCampaignAfterMimicryV276'), clientAst, env);
  env.persistSocialProgress = execute(persistNode, clientAst, env);
  return { env, disk, bytes, writes, events, toasts, published,
    open: origin => execute(entryNode, clientAst, env)(origin),
    begin: (id = P01, runId = campaign.amengiNextRunIdV1(env.saveRef.current.amengiCampaignV1, OWNER, id)) =>
      execute(beginNode, clientAst, env)(id, runId, new Date(Date.parse(OWNER) + 60 * 60_000).toISOString()),
    settle: (runId, result) => execute(reportNode, clientAst, env)(runId, result),
    hydrate: loadedSave => execute(hydrationNode, clientAst, { ...env, loadedSave, restoredStandardHunt: false }, true)(),
    exit: () => execute(exitNode, clientAst, env)(),
    navigateGuard: next => execute(goNode, clientAst, env)(next),
  };
}
function host(c) {
  const h = { ...campaign, ...native, ...kit, ...medical, submitting: { current: false }, settled: { current: false },
    phase: 'journal', sortie: null, result: null, notice: '',
    setPhase: value => { h.phase = value; c.events.push(`phase:${value}`); },
    setSortie: value => { h.sortie = value; }, setResult: value => { h.result = value; },
    setNotice: value => { h.notice = value; }, setSelectedId: value => { h.selectedId = value; },
    setEra: value => { h.era = value; },
    // Same worn kit as the host's useMemo: the campaign look, loadout and inventory.
    get wornKit() { const save = c.env.saveRef.current; return { appearance: identityV3.resolveHunterPresentationV3(save, 'campaign', saves.normalizeHunterAppearanceV146).appearance, loadout: save.loadout, inventory: save.inventory }; },
    props: { get save() { return c.env.saveRef.current; }, suspended: false,
      onBegin: (id, runId, startedAt) => execute(beginNode, clientAst, c.env)(id, runId, startedAt),
      onReport: (runId, result) => c.settle(runId, result) },
  };
  return { state: h,
    start(id = P01, resume = false) {
      h.progress = campaign.normalizeAmengiCampaignProgressV1(c.env.saveRef.current.amengiCampaignV1, OWNER);
      execute(startNode, hostAst, h)(id, resume);
    },
    conserve: () => execute(conserveNode, hostAst, h)(),
  };
}
function journal(c, origin = 'homeworld') { c.env.screen = origin; assert.equal(c.open(origin), true); }
const preserved = save => clone({ profile: save.profile, inventory: save.inventory, appearance: save.appearance,
  loadout: save.loadout, settings: save.settings, homeworld: save.homeworld, spaceRoutesV159: save.spaceRoutesV159,
  companionResidence: save.companionResidence, missionProgress: save.missionProgress });

test('a pending capture keeps both Amengi and life navigation on its unchanged campaign until confirmation', () => {
  const c = client(), before = c.bytes.get(saves.SAVE_STORAGE_KEY), current = clone(c.env.saveRef.current);
  c.env.trackReserveCaptureWriteV1('exact capture write awaiting confirmation');
  assert.equal(c.env.reserveCaptureWritePendingV1, true, 'the real tracker also exposes the retry lock to React');
  for (const destination of ['amengi-campaign', 'clan-chronicle']) {
    c.navigateGuard(destination);
    assert.equal(c.env.screen, 'homeworld', destination);
    assert.match(c.toasts.at(-1), /Confirme l’enregistrement de la capture/);
  }
  assert.equal(c.open('homeworld'), false, 'the entry rejects before changing the departure origin');
  assert.equal(c.env.persistSocialProgress({ profile: { ...current.profile, clanMarks: 999 } }), false);
  assert.equal(c.writes.length, 0); assert.equal(c.published.length, 0);
  assert.equal(c.events.length, 0, 'neither destination replaces the capture command');
  assert.equal(c.bytes.get(saves.SAVE_STORAGE_KEY), before);
  assert.deepEqual(c.env.saveRef.current, current);
  assert.equal(c.env.reserveCapturePendingUpdateRefV1.current, 'exact capture write awaiting confirmation');
  assert.equal(c.env.reserveCaptureWritePendingV1, true);
  c.env.trackReserveCaptureWriteV1(null);
  assert.equal(c.env.reserveCaptureWritePendingV1, false);
  assert.equal(c.open('homeworld'), true, 'the ordinary Amengi entry is available once the lock has cleared');
  assert.equal(c.writes.length, 0, 'unlocking and journal navigation do not fabricate a capture or departure');
});

test('actual entry rejects foreign owners, other screens, modal locks and existing hunts before navigation or writing', () => {
  for (const change of [e => { e.sessionAliveRef.current = false; }, e => { e.entry.ownerCreatedAt = 'foreign'; },
    e => { e.screen = 'deck'; }, e => { e.settingsOpen = true; }, e => { e.archiveTransferBusy = true; },
    e => { e.archiveRecoveryIssue = 'blocked'; }, e => { e.campaignSaveBusy = true; }, e => { e.regionHuntV1 = {}; },
    e => { e.badlandsNativePlayingV1 = true; }, e => { e.pendingSocialWriteRef.current = {}; },
    e => { e.resumableHunt = {}; }, e => { e.activeHuntSessionRef.current = {}; },
    e => { e.saveRef.current.reserveHuntV1 = { active: {} }; },
    e => { e.trackReserveCaptureWriteV1('pending-capture'); },
    e => { e.saveRef.current.lifePathsV1 = { active: { missionId: 'routing-fixture' } }; },
    e => { e.saveRef.current.apprenticeMentorshipV2 = { active: { id: 'routing-fixture' } }; },
    e => { e.saveRef.current.badBloodPredationV2 = { active: { targetId: 'routing-fixture' } }; }]) {
    const c = client(), before = c.bytes.get(saves.SAVE_STORAGE_KEY); change(c.env);
    const unchanged = structuredClone(c.env.saveRef.current);
    assert.equal(c.open('homeworld'), false, change.toString());
    assert.equal(c.writes.length, 0); assert.equal(c.events.length, 0); assert.equal(c.bytes.get(saves.SAVE_STORAGE_KEY), before);
    assert.deepEqual(c.env.saveRef.current, unchanged, 'a routing refusal must preserve the active activity and medical dossier');
  }
});

test('real physical threshold, homeworld presence and reliquary prerequisite control their actual entry points', () => {
  const far = client(); far.env.saveRef.current.homeworld.locationV77.exterior = { x: 0, y: 0 };
  assert.equal(far.open('homeworld'), false); assert.match(far.toasts.at(-1), /seuil/);
  const elsewhere = client(); elsewhere.env.screen = 'armory'; elsewhere.env.hubLocation = 'deck';
  assert.equal(elsewhere.open('armory'), false);
  const locked = client(); locked.env.screen = 'mausoleum';
  assert.equal(locked.open('mausoleum'), false); assert.match(locked.toasts.at(-1), /reliquaire/);
  const near = client(); assert.equal(base.atBadlandsDesertThresholdV1(near.env.saveRef.current), true);
  assert.equal(near.open('homeworld'), true); assert.equal(near.env.screen, 'amengi-campaign');
  assert.equal(near.writes.length, 0, 'opening a journal does not invent a departure');
  const memory = client(initial(true)); memory.env.screen = 'mausoleum'; memory.env.hubLocation = 'deck';
  assert.equal(memory.open('mausoleum'), true); assert.equal(memory.env.amengiCampaignOriginV1, 'mausoleum');
});

test('actual onBegin rejects stale ownership, screen, hunt, gated missions and forged run IDs', () => {
  for (const change of [e => { e.sessionAliveRef.current = false; }, e => { e.entry.ownerCreatedAt = 'foreign'; },
    e => { e.screen = 'armory'; }, e => { e.settingsOpen = true; }, e => { e.activeHuntSessionRef.current = {}; },
    e => { e.resumableHunt = {}; }, e => { e.archiveTransferBusy = true; },
    e => { e.trackReserveCaptureWriteV1('pending-capture'); },
    e => { e.saveRef.current.lifePathsV1 = { active: { missionId: 'routing-fixture' } }; },
    e => { e.saveRef.current.apprenticeMentorshipV2 = { active: { id: 'routing-fixture' } }; },
    e => { e.saveRef.current.badBloodPredationV2 = { active: { targetId: 'routing-fixture' } }; }]) {
    const c = client(); journal(c); change(c.env);
    const unchanged = structuredClone(c.env.saveRef.current), before = c.bytes.get(saves.SAVE_STORAGE_KEY), events = [...c.events];
    assert.equal(c.begin(), false); assert.equal(c.writes.length, 0); assert.equal(c.env.saveRef.current.amengiCampaignV1, undefined);
    assert.deepEqual(c.env.saveRef.current, unchanged);
    assert.equal(c.bytes.get(saves.SAVE_STORAGE_KEY), before);
    assert.deepEqual(c.events, events, 'a refused departure cannot move or publish the campaign');
  }
  const c = client(); journal(c);
  assert.equal(c.begin(P01, 'invented-run'), false);
  assert.equal(c.begin('AME-P-M02'), false); assert.equal(c.begin(A01), false);
  const memory = client(initial(true)); journal(memory, 'mausoleum');
  assert.equal(memory.begin(P01), false, 'the mausoleum cannot start a present-day sortie');
  assert.equal(c.writes.length + memory.writes.length, 0);
});

test('actual component start waits for confirmed GameClient storage before exposing the Hunt phase', () => {
  const c = client(); journal(c); const h = host(c), before = preserved(c.env.saveRef.current);
  c.disk.quota = true; h.start();
  assert.equal(h.state.phase, 'journal'); assert.equal(h.state.sortie, null);
  assert.equal(c.published.length, 0); assert.equal(c.writes.length, 0); assert.match(h.state.notice, /sauvegarde/);
  c.disk.quota = false; h.start();
  assert.equal(h.state.phase, 'hunt'); assert.ok(h.state.sortie);
  assert.equal(c.writes.length, 1);
  assert.ok(c.events.indexOf('storage-write') < c.events.indexOf('publish'));
  assert.ok(c.events.indexOf('publish') < c.events.indexOf('phase:hunt'));
  assert.equal(JSON.parse(c.bytes.get(saves.SAVE_STORAGE_KEY)).amengiCampaignV1.activeRun.runId, h.state.sortie.runId);
  assert.deepEqual(preserved(c.env.saveRef.current), before);
});

test('actual report control retains its result after refused storage and retries without duplicating completion', () => {
  const c = client(); journal(c); const h = host(c); h.start();
  const active = c.env.saveRef.current.amengiCampaignV1.activeRun, result = report(active);
  h.state.result = result; h.state.phase = 'debrief'; c.env.badlandsNativePlayingV1 = true;
  c.env.entry.ownerCreatedAt = 'foreign'; assert.equal(c.settle(active.runId, result), false);
  c.env.entry.ownerCreatedAt = OWNER; c.env.screen = 'armory'; assert.equal(c.settle(active.runId, result), false);
  c.env.screen = 'amengi-campaign'; assert.equal(c.writes.length, 1);
  c.disk.quota = true; h.conserve();
  assert.equal(h.state.phase, 'debrief'); assert.strictEqual(h.state.result, result);
  assert.equal(c.env.saveRef.current.amengiCampaignV1.activeRun.runId, active.runId);
  assert.equal(c.env.badlandsNativePlayingV1, true); assert.equal(c.writes.length, 1);
  c.disk.quota = false; h.conserve();
  assert.equal(h.state.phase, 'journal'); assert.equal(h.state.result, null); assert.equal(h.state.sortie, null);
  assert.equal(c.env.badlandsNativePlayingV1, false); assert.equal(c.writes.length, 2);
  assert.equal(c.env.saveRef.current.amengiCampaignV1.records[P01].attempts, 1);
  assert.equal(c.settle(active.runId, result), true);
  assert.equal(c.env.saveRef.current.amengiCampaignV1.records[P01].completions, 1);
  assert.equal(c.env.saveRef.current.amengiCampaignV1.receipts.length, 1);
});

test('uncertain report readback reconciles the exact receipt and refuses to acknowledge a different result', () => {
  const c = client(); journal(c); assert.equal(c.begin(), true);
  const active = c.env.saveRef.current.amengiCampaignV1.activeRun, result = report(active);
  c.env.badlandsNativePlayingV1 = true; c.disk.uncertain = true;
  assert.equal(c.settle(active.runId, result), false); assert.ok(c.env.pendingSocialWriteRef.current);
  assert.equal(c.env.saveRef.current.amengiCampaignV1.activeRun.runId, active.runId);
  assert.equal(c.settle(active.runId, { ...result, kills: result.kills + 1 }), false);
  assert.equal(c.env.saveRef.current.amengiCampaignV1.activeRun, null);
  assert.equal(c.env.badlandsNativePlayingV1, true, 'a different caller does not receive acknowledgement');
  assert.equal(c.settle(active.runId, result), true); assert.equal(c.env.badlandsNativePlayingV1, false);
  assert.equal(c.env.saveRef.current.amengiCampaignV1.records[P01].attempts, 1);
  assert.equal(c.env.saveRef.current.amengiCampaignV1.receipts.length, 1);
  assert.equal(c.env.pendingSocialWriteRef.current, null);
});

test('a refused present medical return retries one journal attempt and one trauma in the same actual writer', () => {
  const c = client(); journal(c); const h = host(c); h.start();
  assert.equal(h.state.sortie.encounterRun, 0, 'the first native encounter uses its real previous-attempt count');
  assert.deepEqual(h.state.sortie.medical, { playerInjuryModeV1: 'standard', playerRecoverySpeedV1: 1,
    playerTraumaEnabledV1: true });
  const active = c.env.saveRef.current.amengiCampaignV1.activeRun;
  const result = { ...report(active, 'failed'), secondWindUsed: true };
  const before = c.bytes.get(saves.SAVE_STORAGE_KEY), profile = clone(c.env.saveRef.current.profile);
  h.state.result = result; h.state.phase = 'debrief'; c.env.badlandsNativePlayingV1 = true;
  c.disk.quota = true; h.conserve();
  assert.equal(h.state.phase, 'debrief'); assert.strictEqual(h.state.result, result);
  assert.equal(c.env.badlandsNativePlayingV1, true);
  assert.equal(c.bytes.get(saves.SAVE_STORAGE_KEY), before);
  assert.equal(c.env.saveRef.current.prostheticsV1, undefined);
  assert.equal(c.env.saveRef.current.amengiCampaignV1.activeRun.runId, active.runId);
  assert.equal(c.writes.length, 1, 'only the already-confirmed departure has reached storage');
  const pending = c.env.pendingSocialWriteRef.current.attempt.save;
  assert.equal(pending.amengiCampaignV1.records[P01].attempts, 1);
  assert.equal(pending.prostheticsV1.traumas.length, 1, 'the proposed atomic write includes the medical sequel');
  assert.equal(pending.prostheticsV1.traumas[0].sessionId, active.runId);
  c.disk.quota = false; h.conserve();
  assert.equal(h.state.phase, 'journal'); assert.equal(c.env.badlandsNativePlayingV1, false);
  assert.equal(c.writes.length, 2, 'one departure and one confirmed combined return');
  const restored = saves.parseSaveImport(c.bytes.get(saves.SAVE_STORAGE_KEY));
  assert.equal(restored.failure, null);
  assert.equal(restored.save.amengiCampaignV1.records[P01].attempts, 1);
  assert.equal(restored.save.amengiCampaignV1.receipts.length, 1);
  assert.equal(restored.save.amengiCampaignV1.receipts[0].report.secondWindUsed, true);
  assert.equal(restored.save.prostheticsV1.traumas.length, 1);
  assert.equal(restored.save.prostheticsV1.traumas[0].sessionId, active.runId);
  assert.deepEqual(restored.save.profile, profile, 'a therapeutic sequel consumes no marks or honor');
  assert.equal(c.settle(active.runId, result), true, 'the same report may be acknowledged again');
  assert.equal(c.env.saveRef.current.amengiCampaignV1.records[P01].attempts, 1);
  assert.equal(c.env.saveRef.current.prostheticsV1.traumas.length, 1);
  assert.equal(c.settle(active.runId, { ...result, secondWindUsed: false }), false,
    'a different medical history cannot borrow the already-confirmed acknowledgement');
});

test('actual entry and report preserve all four departure origins through the real save serializer', () => {
  for (const context of [
    { origin: 'homeworld', hubLocation: 'homeworld', coastReturn: 'homeworld', stationReturn: 'homeworld' },
    { origin: 'armory', hubLocation: 'homeworld', coastReturn: 'armory', stationReturn: 'ship' },
    { origin: 'badlands-native', hubLocation: 'homeworld', coastReturn: 'armory', stationReturn: 'briefing' },
    { origin: 'mausoleum', hubLocation: 'clan-ship', coastReturn: 'armory', stationReturn: 'clan-ship' },
  ]) {
    const c = client(initial(true)), before = preserved(c.env.saveRef.current);
    c.env.hubLocation = context.hubLocation; c.env.badlandsNativeReturnV1 = context.coastReturn; c.env.stationReturnScreen = context.stationReturn;
    journal(c, context.origin); assert.equal(c.begin(A01), true);
    const active = c.env.saveRef.current.amengiCampaignV1.activeRun;
    assert.deepEqual(active.departureContext, context);
    const restored = saves.parseSaveImport(saves.exportSave(c.env.saveRef.current));
    assert.equal(restored.failure, null); assert.deepEqual(restored.save.amengiCampaignV1.activeRun.departureContext, context);
    c.env.amengiCampaignOriginV1 = 'homeworld'; c.env.hubLocation = 'homeworld';
    c.env.badlandsNativeReturnV1 = 'homeworld'; c.env.stationReturnScreen = 'homeworld';
    c.hydrate(restored.save);
    assert.deepEqual({ origin: c.env.amengiCampaignOriginV1, hubLocation: c.env.hubLocation,
      coastReturn: c.env.badlandsNativeReturnV1, stationReturn: c.env.stationReturnScreen }, context);
    assert.equal(c.env.screen, 'amengi-campaign');
    assert.equal(c.settle(active.runId, report(active, 'abandoned')), true);
    assert.deepEqual(c.env.saveRef.current.amengiCampaignV1.receipts.at(-1).departureContext, context);
    assert.equal(c.env.saveRef.current.amengiCampaignV1.completedMissionIds.includes(A01), false);
    assert.deepEqual(preserved(c.env.saveRef.current), before);
    c.exit(); assert.equal(c.env.screen, context.origin, 'actual onExit retains the hydrated origin');
  }
});

test('an active durable departure blocks unrelated campaign writes and navigation until its report is kept', () => {
  const c = client(); journal(c); assert.equal(c.begin(), true);
  const current = c.env.saveRef.current, before = c.bytes.get(saves.SAVE_STORAGE_KEY);
  for (const update of [{ profile: { ...current.profile, clanMarks: 999 } },
    { appearance: clone(current.appearance) }, { inventory: clone(current.inventory) }, {}])
    assert.equal(c.env.persistSocialProgress(update), false);
  for (const destination of ['title', 'armory', 'homeworld', 'map']) {
    c.navigateGuard(destination); assert.equal(c.env.screen, 'amengi-campaign');
  }
  assert.equal(c.bytes.get(saves.SAVE_STORAGE_KEY), before); assert.equal(c.writes.length, 1);
  const active = current.amengiCampaignV1.activeRun;
  assert.equal(c.settle(active.runId, report(active, 'abandoned')), true);
  assert.equal(c.env.persistSocialProgress({ profile: { ...c.env.saveRef.current.profile, clanMarks: 38 } }), true);
  assert.equal(c.env.saveRef.current.profile.clanMarks, 38);
  assert.equal(c.env.saveRef.current.amengiCampaignV1.completedMissionIds.length, 0);
});
