import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const panel = qa.load('app/game/FieldSupplyPanelV3.tsx');
const supply = qa.load('app/game/systems/fieldSupplyV3.ts');
const campaign = qa.load('app/game/fieldSupplyCampaignV3.ts');
const spatial = qa.load('app/game/systems/clanShipInterior.ts');
const saves = qa.load('app/game/save.ts');
const arsenal = qa.load('app/game/systems/arsenal.ts');
const art = qa.load('app/game/data/fieldSupplyArtV3.json');
const OWNER = '2026-12-08T14:00:00.000Z', S = 'wolf-trace-syringe', C = 'wolf-cleaner';
const observation = (roomId = 'reconnaissance') => spatial.observeClanShipSupportFacilityV2(roomId,
  spatial.CLAN_SHIP_INTERIOR_ROOMS[roomId].servicePoint, OWNER, true);
function fixture() {
  const save = saves.defaultSave(OWNER); save.inventory.unlockedGearIds.push(S, C);
  save.loadout.gearIds = [S, 'audio-decoy']; save.profile.clanMarks = 20;
  const initialized = campaign.campaignFieldSupplyStateV3(save); assert(initialized.ok);
  initialized.state.supplies[S] = 1; initialized.state.supplies[C] = 0;
  save.fieldSupplyV3 = initialized.state;
  const access = campaign.campaignFieldSupplyAccessV3(save);
  const calls = [];
  return { save, calls, controlled: { state: initialized.state, clanMarks: 20,
    capacities: access.capacities, unlockedGearIds: access.unlockedGearIds, equippedGearIds: save.loadout.gearIds,
    onRestock(command, at) { calls.push({ command, at }); return { ok: true, message: 'Enregistré.' }; } } };
}
const commandFor = controlled => ({ gearId: S, quantity: 1, expectedRevision: controlled.state.revision });
const renderPanel = (controlled, suspended = false) => qa.render('app/game/FieldSupplyPanelV3.tsx',
  { controlled, suspended, observation: observation(), observe: observation });
const renderCase = (state, open) => qa.render('app/game/FieldSupplyCaseV3.tsx', { state, open, x: 200, y: 180, depth: 4 });

test('submission checks the current observation, including owner, room, location, distance and active accessibility', () => {
  const { controlled, calls } = fixture(), command = commandFor(controlled), at = observation();
  const before = structuredClone(controlled.state);
  for (const current of [null, { ...at, ownerCreatedAt: 'foreign' }, observation('voliere'),
    { ...at, locationId: 'clan-ship:hangar' }, { ...at, ownerDistancePx: 64.01 }, { ...at, ownerDistancePx: NaN },
    { ...at, ownerDistancePx: -1 }, { ...at, active: false }, { ...at, accessible: false }]) {
    assert.equal(panel.submitFieldSupplyRestockV3(controlled, command, current, false).ok, false);
  }
  assert.equal(calls.length, 0); assert.deepEqual(controlled.state, before);
  const current = { ...at, ownerDistancePx: 64 };
  assert.equal(panel.submitFieldSupplyRestockV3(controlled, command, current, false).ok, true);
  assert.deepEqual(calls, [{ command, at: current }]); assert.deepEqual(controlled.state, before);
  assert.equal(panel.submitFieldSupplyRestockV3(controlled, command, { ...at, ownerDistancePx: 200 }, false).ok, false);
  assert.equal(calls.length, 1, 'a previous valid observation never authorizes a later distant request');
});

test('pause, blocked save, stale revision, active sortie and invalid quote cannot reach the callback', () => {
  const { controlled, calls, save } = fixture(), at = observation(), command = commandFor(controlled);
  assert.equal(panel.submitFieldSupplyRestockV3(controlled, command, at, true).ok, false);
  assert.equal(panel.submitFieldSupplyRestockV3({ ...controlled, blocked: true }, command, at, false).ok, false);
  assert.equal(panel.submitFieldSupplyRestockV3(controlled, { ...command, expectedRevision: 10 }, at, false).ok, false);
  assert.equal(panel.submitFieldSupplyRestockV3({ ...controlled, clanMarks: 1 }, command, at, false).ok, false);
  assert.equal(panel.submitFieldSupplyRestockV3({ ...controlled, unlockedGearIds: [] }, command, at, false).ok, false);
  assert.equal(panel.submitFieldSupplyRestockV3(controlled, { ...command, quantity: 3 }, at, false).ok, false);
  const departure = campaign.prepareCampaignFieldSupplyV3(save, 'field-supply-ui:1', 'jungle-vey'); assert(departure.ok);
  assert.equal(panel.submitFieldSupplyRestockV3({ ...controlled, state: departure.state },
    { ...command, expectedRevision: departure.state.revision }, at, false).ok, false);
  assert.equal(calls.length, 0);
});

test('refused campaign writes return their real message without optimistic stock or budget changes', () => {
  const { controlled, calls } = fixture(), before = structuredClone(controlled.state);
  controlled.onRestock = (command, at) => { calls.push({ command, at }); return { ok: false, message: 'Écriture refusée.' }; };
  const result = panel.submitFieldSupplyRestockV3(controlled, commandFor(controlled), observation(), false);
  assert.deepEqual(result, { ok: false, message: 'Écriture refusée.' }); assert.equal(calls.length, 1);
  assert.deepEqual(controlled.state, before); assert.equal(controlled.clanMarks, 20);
});

test('the panel displays exact depot counts, actual capacities and unequipped status', () => {
  const { controlled } = fixture(), html = renderPanel(controlled);
  assert.match(html, /data-field-supply="wolf-trace-syringe" data-field-supply-stock="1"/);
  assert.match(html, /data-field-supply="wolf-cleaner" data-field-supply-stock="0"/);
  assert.match(html, /<dd>1 \/ 3<\/dd>/); assert.match(html, /<dd>0 \/ 2<\/dd>/);
  assert.match(html, /Équipé pour le prochain départ/); assert.match(html, /À équiper à l’armurerie/);
  assert.match(html, /role="status" aria-live="polite"/);
  const commands = [...html.matchAll(/<button\b[^>]*data-field-supply-restock[^>]*>/g)]; assert.equal(commands.length, 4);
  for (const suspended of [true, false]) {
    const disabled = renderPanel({ ...controlled, blocked: !suspended }, suspended);
    const buttons = [...disabled.matchAll(/<button\b[^>]*data-field-supply-restock[^>]*>/g)];
    assert.equal(buttons.length, 4); assert(buttons.every(button => /disabled=""/.test(button[0])));
  }
});

test('deployed doses are labelled as departure amounts and no longer appear as depot stock', () => {
  const { controlled, save } = fixture();
  const started = campaign.prepareCampaignFieldSupplyV3(save, 'field-supply-ui:2', 'jungle-vey'); assert(started.ok);
  const html = renderPanel({ ...controlled, state: started.state });
  assert.match(html, /Une sortie utilise cette mallette/); assert.match(html, /Emportées au départ/);
  assert.match(html, /data-field-supply="wolf-trace-syringe" data-field-supply-stock="0"/);
  assert.doesNotMatch(renderCase(started.state, true), /data-field-supply-case-item=/);
});

test('open case occupants use real positive stock; an empty or closed case has no painted doses', () => {
  const { controlled } = fixture(), state = controlled.state;
  let html = renderCase(state, true);
  assert.match(html, /data-field-supply-case="open"/);
  assert.match(html, /data-field-supply-case-item="wolf-trace-syringe"/);
  assert.match(html, /<b>×1<\/b>/); assert.doesNotMatch(html, /data-field-supply-case-item="wolf-cleaner"/);
  const filled = supply.cloneFieldSupplyV3(state); filled.supplies[C] = 2;
  html = renderCase(filled, true); assert.match(html, /data-field-supply-case-item="wolf-cleaner"/); assert.match(html, /<b>×2<\/b>/);
  const empty = supply.cloneFieldSupplyV3(state); empty.supplies[S] = 0;
  html = renderCase(empty, true); assert.doesNotMatch(html, /data-field-supply-case-item=/);
  assert.doesNotMatch(html, /\/assets\/hunt-support-v1\//);
  html = renderCase(filled, false); assert.match(html, /wolf-cleaner-case-closed\.png/);
  assert.match(html, /data-field-supply-case="closed"/); assert.doesNotMatch(html, /data-field-supply-case-item=/);
  assert.doesNotMatch(html, /\/assets\/hunt-support-v1\//);
});

test('the two authored PNGs match their metadata and contain visible pixels inside transparent margins', async () => {
  assert.equal(art.version, 3); assert.equal(art.assets.length, 2);
  assert.deepEqual(art.assets.map(asset => asset.id).sort(), ['wolf-cleaner-case-closed', 'wolf-cleaner-case-open']);
  const fingerprints = new Set();
  for (const asset of art.assets) {
    const bytes = await readFile(new URL('../public' + asset.src, import.meta.url));
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.format, 'png'); assert.equal(metadata.hasAlpha, true);
    assert.equal(metadata.width, asset.sourceWidth); assert.equal(metadata.height, asset.sourceHeight);
    assert.equal(bytes.length, asset.bytes); assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256);
    const bounds = asset.alphaBounds;
    assert(bounds.x > 0 && bounds.y > 0 && bounds.width > 0 && bounds.height > 0);
    assert(bounds.x + bounds.width < metadata.width); assert(bounds.y + bounds.height < metadata.height);
    assert(asset.pivot.x >= bounds.x && asset.pivot.x <= bounds.x + bounds.width);
    assert(asset.pivot.y >= bounds.y && asset.pivot.y <= bounds.y + bounds.height);
    const alpha = await sharp(bytes).extractChannel('alpha').raw().toBuffer();
    assert(alpha.includes(0), 'the case has transparent margins');
    let left = metadata.width, top = metadata.height, right = -1, bottom = -1;
    // The visible crop ignores the almost transparent generation fringe. This
    // checks two frame bounds, not a visual similarity or artistic judgment.
    for (let y = 0; y < metadata.height; y++) for (let x = 0; x < metadata.width; x++) {
      if (alpha[y * metadata.width + x] <= 8) continue;
      left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
    }
    assert(right >= left && bottom >= top, 'the authored PNG contains visible pixels');
    assert.deepEqual({ x: left, y: top, width: right - left + 1, height: bottom - top + 1 }, bounds);
    fingerprints.add(asset.sha256);
  }
  assert.equal(fingerprints.size, 2, 'open and closed are distinct authored assets');
});

test('UI capacity access matches native arsenal statistics at every supported difficulty and upgrade', () => {
  const { save } = fixture();
  const data = qa.load('app/game/data.ts');
  for (const difficulty of data.DIFFICULTIES) for (const level of [0, 1, 2]) {
    save.settings.difficultyId = difficulty.id; save.inventory.gearUpgrades[S] = level; save.inventory.gearUpgrades[C] = level;
    const access = campaign.campaignFieldSupplyAccessV3(save);
    for (const gearId of [S, C]) assert.equal(access.capacities[gearId], arsenal.effectiveGearStats(gearId, level, difficulty.id).maxCharges);
  }
  const parsed = saves.parseSaveImport(saves.exportSave(save)); assert(parsed.save, parsed.failure);
  assert.deepEqual(parsed.save.fieldSupplyV3, save.fieldSupplyV3);
  assert.equal(parsed.save.fieldSupplyV3.supplies[S], 1, 'reading an upgraded imported save does not refill its ledger');
});
