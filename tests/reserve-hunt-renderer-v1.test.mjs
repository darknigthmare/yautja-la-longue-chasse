import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const { defaultSave } = source.load('app/game/save.ts');
const { createReserveHuntV1 } = source.load('app/game/systems/reserveHuntV1.ts');
const { createReserveHuntFieldV1, stepReserveHuntField } = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const { reservePreyLabelV1 } = source.load('app/game/systems/reserveHuntCatalogueV1.ts');
const { createPitPersonalFighterV147 } = source.load('app/game/systems/pitPersonalFighterV147.ts');
const { solveHunterRig, transformPoint } = source.load('app/game/hunterRig.ts');
const { mobilitySourceArt } = source.load('app/game/systems/mobility/sourceArt.ts');

const OWNER = '2026-12-08T14:00:00.000Z';
const SHIP = 'classic-predator-spaceship';
const RIG = 'app/game/HunterRigPreview.tsx';
const FIELD = 'app/game/ReserveHuntFieldV1.tsx';

/** These isolated render fixtures never go through or change campaign storage.
 * Actual React components and the native factories run; only CSS names are
 * substituted by the shared SSR loader. This does not inspect browser pixels. */
function renderFixture(equipment = 'standard', { prey, supports = [], draft: patch = {} } = {}) {
  const save = defaultSave(OWNER);
  save.loadout = { armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['netgun', 'motion-sensor'] };
  const state = createReserveHuntV1(OWNER);
  const actors = prey ?? [{ id: 'stasis:1:sere-voss', definitionId: 'sere-voss', source: 'stasis' }];
  const draft = { ...state.draft, equipment, headStartSeconds: 0,
    preyIds: actors.filter(actor => actor.source === 'stasis').map(actor => actor.id), ...patch };
  const active = createReserveHuntFieldV1({ runId: `reserve:${OWNER}:7`, shipId: SHIP, draft,
    loadout: save.loadout, paidCost: 52, launchRevision: 1, prey: actors, supports });
  save.reserveHuntV1 = { ...state, draft, active };
  return save;
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

function renderField(save, extra = {}) {
  return source.render(FIELD, { save, ...extra,
    onCommand() { assert.fail('Le rendu initial ne doit pas écrire une commande de campagne.'); },
    onExit() { assert.fail('Le rendu initial ne doit pas quitter la chasse.'); },
  });
}

const rigSlots = html => new Set([...html.matchAll(/data-rig-slot="([^"]+)"/g)].map(match => match[1]));

function assertPersonalKit(html) {
  const slots = rigSlots(html);
  for (const slot of ['armor-chest-classic', 'armor-belt', 'gauntlet-base', 'gauntlet-lid',
    'mask-jungle', 'caster-cannon', 'blade-housing', 'wristblades', 'gear-netgun']) {
    assert(slots.has(slot), `Le paquetage personnel doit garder la couche ${slot}.`);
  }
  assert.match(html, /data-armor-equipped="hunter"/);
  assert.match(html, /data-gauntlet-equipped="jungle-hunter"/);
  assert.match(html, /data-mask="jungle"/);
}

test('les options de réserve conservent le rig équipé par défaut et la vraie fiche de duel', () => {
  const save = deepFreeze(renderFixture());
  const props = { appearance: save.appearance, ...save.loadout };
  const implicit = source.render(RIG, props);
  assertPersonalKit(implicit);
  assert.equal(implicit, source.render(RIG, { ...props, showArmor: true, showGauntlet: true }),
    'Les anciens appelants sans ces options doivent garder exactement leur rendu.');
  const personal = createPitPersonalFighterV147({ hunterName: save.profile.hunterName,
    appearance: save.appearance, appearanceSource: 'campaign', outfitName: null, loadout: save.loadout });
  const pit = source.render('app/game/PitPersonalFighterCardV147.tsx', { personal });
  assert.match(pit, /data-pit-personal-fighter-v147="true"/);
  assertPersonalKit(pit);
  assert.deepEqual(personal.loadout, save.loadout);
});

for (const equipment of ['standard', 'unarmed', 'blades']) {
  test(`le terrain rend le contrat ${equipment} sans modifier le paquetage possédé`, () => {
    const save = renderFixture(equipment);
    const before = structuredClone(save);
    const html = renderField(deepFreeze(save));
    const slots = rigSlots(html);
    assert.match(html, /data-reserve-managed-field="true"/);
    assert(slots.has('body-torso') && (slots.has('body-head') || html.includes('data-hunter-face-surface')),
      'Le corps natif reste présent, avec sa surface faciale lorsque le masque est retiré.');
    if (equipment === 'standard') {
      assertPersonalKit(html);
      assert.match(html, /équipement personnel/);
    } else {
      const forbidden = [...slots].filter(slot => /^(armor-|gauntlet-|mask-|caster-|weapon-|gear-)/.test(slot));
      assert.deepEqual(forbidden, [], 'Le terrain ne doit pas dessiner les éléments exclus du contrat.');
      assert.match(html, /data-armor-equipped="none"/);
      assert.match(html, /data-gauntlet-equipped="none"/);
      assert.match(html, /data-mask="off"/);
      assert.equal(slots.has('blade-housing'), equipment === 'blades');
      assert.equal(slots.has('wristblades'), equipment === 'blades');
      assert.match(html, equipment === 'blades' ? /lames seules/ : /sans armes, armure ni appareils/);
    }
    assert.deepEqual(save, before, 'Rendre une restriction ne réécrit ni la sauvegarde ni le manifeste.');
  });
}

test('le terrain découpe les cellules natives et garde les captifs vivants distincts des morts', () => {
  const save = renderFixture('standard', { prey: [
    { id: 'stasis:1:sere-voss', definitionId: 'sere-voss', source: 'stasis' },
    { id: 'stasis:2:sere-voss', definitionId: 'sere-voss', source: 'stasis' },
    { id: 'stasis:3:sere-voss', definitionId: 'sere-voss', source: 'stasis' },
    { id: 'stasis:4:sere-voss', definitionId: 'sere-voss', source: 'stasis' },
  ] });
  // Isolated visual states; these fixtures never replace campaign outcomes.
  save.reserveHuntV1.active.tick = 6;
  save.reserveHuntV1.active.prey[0].status = 'active';
  save.reserveHuntV1.active.prey[1].status = 'stunned';
  save.reserveHuntV1.active.prey[2].status = 'captured';
  save.reserveHuntV1.active.prey[3].status = 'dead';
  const html = renderField(deepFreeze(save));
  const bodies = [...html.matchAll(/<span data-reserve-art-v5="([^"]+)"[^>]*data-reserve-art-frame="(\d+)"[^>]*style="([^"]+)"/g)];
  assert.equal(bodies.length, 4);
  assert.deepEqual(bodies.map(body => body[1]), ['walk', 'restrained', 'stasis', 'dead']);
  assert.deepEqual(bodies.slice(1).map(body => Number(body[2])), [4, 4, 5],
    'L’immobilisation et la stase utilisent la cellule vivante, la mort seule utilise la dernière.');
  for (const body of bodies) assert.match(body[3], /width:145px;height:108\.75px;/,
    'Le corps conserve le rapport natif 256 × 192.');
  const windows = [...html.matchAll(/data-reserve-art-window-v5="([^"]+)"/g)].map(match => match[1]);
  assert.equal(windows.length, 4);
  assert(windows.every(window => /^\d+:0:256:192$/.test(window)),
    'Chaque fenêtre prélève une seule cellule native et jamais la planche entière.');
  const identities = [
    ['stasis:1:sere-voss', 'Sere Voss · convoi 1'],
    ['stasis:2:sere-voss', 'Éclaireuse armée · C2-01'],
  ];
  for (const [id, label] of identities) {
    assert.equal(reservePreyLabelV1('sere-voss', id), label);
    assert(html.includes(label), `Le terrain doit montrer l’identité ${label}.`);
  }
  const reduced = renderField(save, { reducedMotion: true });
  const reducedBodies = [...reduced.matchAll(/data-reserve-art-v5="([^"]+)"[^>]*data-reserve-art-frame="(\d+)"/g)];
  assert.deepEqual(reducedBodies.map(body => Number(body[2])), [0, 4, 4, 5],
    'La réduction des animations conserve les captifs vivants et la distinction de mort.');
  const nativeId = `native:reserve:${OWNER}:7:ghost-amber`;
  const wild = renderFixture('standard', { draft: { worldId: 'avar-kesh', source: 'wild' },
    prey: [{ id: nativeId, definitionId: 'ghost-amber', source: 'wild' }] });
  const nativeLabel = 'Spectre d’ambre · trace 7';
  assert.equal(reservePreyLabelV1('ghost-amber', nativeId), nativeLabel);
  assert(renderField(deepFreeze(wild)).includes(nativeLabel));
});

test('la monte simulée rend une pose assise stable sans changer la pose des anciens appelants', () => {
  const save = renderFixture('standard', { supports: [{ id: 'kha_rha', name: 'Kha’Rha', kind: 'mount', maxHealth: 100 }] });
  let field = save.reserveHuntV1.active;
  for (let tick = 0; tick < 181; tick += 1) field = stepReserveHuntField(field);
  field = stepReserveHuntField(field, { mount: true });
  assert.equal(field.player.mounted, true, 'La fixture monte par la vraie commande à proximité de la monture.');
  save.reserveHuntV1.active = field;
  const html = renderField(deepFreeze(save));
  assert.match(html, /data-reserve-hunter="true" data-mounted="true"/);
  assert.match(html, /data-pose="mounted"/);
  assert(html.includes(mobilitySourceArt('kha_rha').src), 'La monture utilise son asset natif.');
  assertPersonalKit(html);

  const standing = solveHunterRig({ pose: 'idle', facing: 1, phase: 0, speed: 0 });
  const seated = solveHunterRig({ pose: 'mounted', facing: 1, phase: 0, speed: 0 });
  const point = (frame, bone) => transformPoint(frame.bones[bone], { x: 0, y: 0 });
  assert.deepEqual(point(seated, 'pelvis'), point(standing, 'pelvis'), 'L’assise ne détache pas le bassin de son ancrage.');
  for (const bone of ['footFront', 'footBack']) {
    assert(point(seated, bone).y < point(standing, bone).y, 'Les genoux fléchis relèvent les pieds.');
  }
  assert.deepEqual(seated.bones, solveHunterRig({ pose: 'mounted', facing: 1, phase: .37, speed: 0 }).bones,
    'À l’arrêt, le cavalier ne pédale pas au fil de la phase de marche.');
  for (const facing of [-1, 1]) {
    const moving = solveHunterRig({ pose: 'mounted', facing, phase: .23, speed: 235 });
    for (const matrix of Object.values(moving.bones)) assert(Object.values(matrix).every(Number.isFinite));
  }
  assert.match(source.render(RIG, { appearance: save.appearance, ...save.loadout }), /data-pose="idle"/,
    'Le mode monté reste une option explicite du terrain.');
});
