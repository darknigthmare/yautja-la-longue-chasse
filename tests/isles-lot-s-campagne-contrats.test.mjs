import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

/** Story ISLES-LOT-S : chapitres CH-10 à CH-15 (fil de chasse, GD9), contrats du clan et primes sur les quatorze îles. */
const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoHuntV1";
export * from "./app/game/isles/islesStoryHuntV2";
export * from "./app/game/isles/islesFilDeChasseV1";
export * from "./app/game/isles/islesStoryScenesV2";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const K = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name + '.json', 'utf8'));
const FIL = await json('islesFilDeChasseV1'), STORY = await json('islesStoryV2'), HUNT = await json('islesArchipelagoHuntV1');
const FREE = await json('islesFreeHuntV1'), LIVING = await json('islesLivingWorldV1'), ARCHIPELAGO = await json('islesArchipelagoV1');
const MISSIONS = await json('islesMissionsV1'), GRAY = await json('islesGrayhavenCampaignV1'), SIEGE = await json('islesSiegeIronhookV1');
const RULES = K.islesFilRulesV1 ? K.islesFilRulesV1(FIL) : FIL;
const ILES = ['grayhaven', 'redmesa', 'hollowpine', 'ember', 'calder', 'steelwater', 'eastbank', 'highland', 'halcyon-cay', 'verdant',
  'solana', 'saltmarsh', 'frost-isle', 'tallgrass'];
const SEED = 20261215, DAY = 3;
const NOUVEAUX = ['CH-10', 'CH-11', 'CH-12', 'CH-13', 'CH-14', 'CH-15'];
/** Tous les textes des données de The Isles, pour vérifier qu'un drapeau de chapitre est bien posé quelque part. */
const DATA = (await Promise.all(['islesStoryScenesV2', 'islesStoryAnnexesV2', 'islesGrayhavenCampaignV1', 'islesGrayhavenSiegeV1', 'islesBossesV1',
  'islesCordonV1', 'islesStoryV2'].map(name => readFile('app/game/data/' + name + '.json', 'utf8')))).join('\n')
  // Lot AB : la récompense du siège de la suite (siege-ironhook-done) est posée par le code de la suite, pas par une donnée JSON.
  + '\n' + await readFile('app/game/isles/islesBibleSuiteSiegeV1.ts', 'utf8');
const allBounties = K.islesStoryHuntRulesV2(HUNT, STORY, {reputation: 10, day: 0, night: true, flags: ['ironhookOpen']}).bounties.list;
const p = (extra = {}) => ({missions: {}, flags: [], cordonStage: 1, primes: [], ...extra});

test('données : CH-10 à CH-15 suivent CH-09, chaque condition se lit dans des données existantes', () => {
  assert.deepEqual(RULES.chapitres.map(c => c.id), Array.from({length: 15}, (_, i) => 'CH-' + String(i + 1).padStart(2, '0')));
  const missionIds = new Set([...MISSIONS.list.map(m => m.id), ...JSON.stringify(GRAY).match(/I-GH-\d+/g), ...JSON.stringify(SIEGE).match(/I-SG-\d+/g)]);
  const bountyIds = new Set(allBounties.map(b => b.id));
  const fils = new Set(NOUVEAUX.map(id => RULES.chapitres.find(c => c.id === id).fil));
  assert.deepEqual([...fils].sort(), ['argos', 'bad-blood', 'hale'], 'les trois fils rouges');
  for (const id of NOUVEAUX) {
    const c = RULES.chapitres.find(item => item.id === id);
    assert.ok(FIL.fils[c.fil] && c.titre && c.objectif.length > 20, id);
    assert.ok(c.fini.length >= 1, id);
    for (const cond of c.fini) {
      for (const m of cond.missions ?? []) assert.ok(missionIds.has(m), id + ' mission ' + m);
      for (const flag of [...(cond.flagsAny ?? []), ...(cond.flagsAll ?? [])]) assert.ok(flag === 'siegeDone' || DATA.includes('"' + flag + '"'), id + ' drapeau ' + flag);
      for (const b of cond.primes ?? []) assert.ok(bountyIds.has(b), id + ' prime ' + b);
      if (cond.primesMin !== undefined) assert.ok(cond.primesMin <= allBounties.length, id + ' primesMin atteignable');
    }
  }
});

test('passage : chaque nouveau chapitre se clôt et ouvre le suivant, jusqu’au dénouement', () => {
  const base = {flags: ['siegeDone'], missions: {'I-SG-01': 'done'}};
  let at = K.islesFilChapitreV1(RULES, p(base));
  assert.equal(at.chapitre.id, 'CH-10');
  assert.deepEqual(at.progression, {faits: 0, total: 3});
  at = K.islesFilChapitreV1(RULES, p({...base, primes: ['doc', 'skov']}));
  assert.equal(at.chapitre.id, 'CH-10');
  assert.deepEqual(at.progression, {faits: 2, total: 3});
  at = K.islesFilChapitreV1(RULES, p({...base, primes: ['doc', 'skov', 'spark']}));
  assert.equal(at.chapitre.id, 'CH-11', 'trois primes closent CH-10');
  at = K.islesFilChapitreV1(RULES, p({...base, primes: ['doc', 'skov', 'spark', 'le-banni~2']}));
  assert.equal(at.chapitre.id, 'CH-12', 'une nouvelle tête du Banni compte pour la sienne');
  const ouvert = {...base, primes: ['doc', 'skov', 'spark', 'le-banni'], cordonStage: 5};
  at = K.islesFilChapitreV1(RULES, p(ouvert));
  assert.equal(at.chapitre.id, 'CH-13');
  assert.deepEqual(at.progression, {faits: 0, total: 2});
  const mains = {...ouvert, primes: [...ouvert.primes, 'le-guetteur-de-la-lande', 'corwin-ashby']};
  at = K.islesFilChapitreV1(RULES, p(mains));
  assert.equal(at.chapitre.id, 'CH-14');
  at = K.islesFilChapitreV1(RULES, p({...mains, primes: [...mains.primes, 'l-effaceur']}));
  assert.equal(at.chapitre.id, 'CH-14', 'sans jugement de Vash’Tar, CH-14 tient');
  const sang = {...mains, primes: [...mains.primes, 'l-effaceur'], flags: [...base.flags, 'vashtarErased']};
  at = K.islesFilChapitreV1(RULES, p(sang));
  assert.equal(at.chapitre.id, 'CH-15');
  assert.deepEqual(at.progression, {faits: 7, total: 10});
  at = K.islesFilChapitreV1(RULES, p({...sang, primes: [...sang.primes, 'predicateur', 'torres', 'lourd']}));
  assert.equal(at.chapitre.id, 'CH-15', 'sans la fin de Hale, le dénouement attend');
  at = K.islesFilChapitreV1(RULES, p({...sang, primes: [...sang.primes, 'predicateur', 'torres', 'lourd'], flags: [...sang.flags, 'haleArcEnded']}));
  assert.equal(at.chapitre, null, 'les trois fils sont clos');
  assert.equal(at.index, 15);
});

test('passage : une ancienne sauvegarde sans primes garde son chapitre', () => {
  const at = K.islesFilChapitreV1(RULES, {missions: {}, flags: ['siegeDone'], cordonStage: 6});
  assert.equal(at.chapitre.id, 'CH-13', 'CH-12 se lit au cordon : CH-10 et CH-11 sont tenus pour faits');
});

const src = {...K.islesHuntSourcesV1(FREE, LIVING)};
src.free = {...src.free, contracts: {...K.islesStoryVerdantContractsV2(FREE.contracts, STORY, 10), perDay: 999}};
const rules = K.islesStoryHuntRulesV2(HUNT, STORY, {reputation: 10, day: DAY, night: true, flags: ['ironhookOpen']});
const zonesOf = id => (ARCHIPELAGO.islands.find(i => i.id === id)?.zones ?? []).map(z => z.id);
const kill = (contract, extra = {}) => ({target: contract.target, weapon: contract.condition === 'blade' ? 'blade' : 'plasma', night: contract.condition === 'night',
  dawnDusk: contract.condition === 'dawnDusk', seen: contract.condition !== 'unseen', masked: contract.condition === 'masked', eyeLevel: contract.condition === 'eyeLevel', ...extra});

test('contrats : chaque modèle du clan se tire sur son île, sur une proie digne, avec une récompense bornée', () => {
  const clan = STORY.contracts.templates.filter(t => t.islands);
  assert.ok(clan.length >= 26);
  for (const t of clan) {
    assert.ok(t.reward >= 100 && t.reward <= 200, t.id);
    const island = t.islands[0];
    const drawn = K.islesHuntContractsV1(rules, src, island, SEED, DAY).find(c => c.id === island + ':' + t.id + ':' + t.target);
    assert.ok(drawn, t.id + ' se tire sur ' + island);
    for (const other of ILES.filter(i => !t.islands.includes(i) && i !== 'verdant'))
      assert.ok(!K.islesHuntContractsV1(rules, src, other, SEED, DAY).some(c => c.id.startsWith(other + ':' + t.id + ':')), t.id + ' pas sur ' + other);
    if (drawn.kind === 'person') {
      const type = LIVING.people.types[t.target];
      assert.ok(type.armed && type.honor > 0 && !/enfant|lyceen|child/.test(t.target), t.id + ' : un Ooman armé et digne');
    } else assert.ok(LIVING.species[t.target].honor >= HUNT.contracts.minHonor, t.id + ' : une bête digne');
  }
});

test('contrats : sur chacune des quatorze îles, un contrat du clan est pris puis rendu', () => {
  for (const island of ILES) {
    let board = K.createIslesHuntBoardV1(SEED, DAY, null);
    const read = K.islesHuntReadV1(rules, src, board, island);
    board = read.board;
    const contract = read.contracts.find(c => island === 'verdant' ? STORY.contracts.verdantTemplates.some(t => c.id === island + ':' + t.id) : c.id.includes(':clan-'));
    assert.ok(contract, island + ' : un contrat du clan est lu');
    assert.ok(board.accepted.includes(contract.id), island + ' : pris');
    let honor = 0;
    for (let i = 0; i < contract.count; i++) { const out = K.islesHuntKillV1(rules, src, board, kill(contract)); board = out.board; honor += out.honor; }
    assert.ok(board.done.includes(contract.id), island + ' : rendu');
    assert.ok(honor >= contract.reward, island + ' : récompense ' + contract.reward);
    const wrong = K.islesHuntKillV1(rules, src, K.islesHuntReadV1(rules, src, K.createIslesHuntBoardV1(SEED, DAY, null), island).board, kill(contract, {target: 'enfant'}));
    assert.equal(wrong.honor, 0, island + ' : un enfant ne paie jamais');
  }
});

test('primes : chacune des quatorze îles a au moins une prime, prise une fois, sur ses propres zones', () => {
  for (const island of ILES) {
    const open = K.islesHuntOpenBountiesV1(rules, [], island);
    assert.ok(open.length >= 1, island + ' a une prime');
    const bounty = open[0];
    const type = LIVING.people.types[bounty.type];
    assert.ok(type?.armed && type.honor > 0, bounty.id + ' est armé et digne');
    for (const zone of bounty.zones) assert.ok(zonesOf(island).includes(zone), bounty.id + ' zone ' + zone);
    assert.ok(bounty.reward >= 300 && bounty.reward <= 400, bounty.id);
    const claim = K.islesHuntClaimBountyV1(rules, [], 'prime:' + bounty.id);
    assert.equal(claim.reward, bounty.reward);
    assert.equal(K.islesHuntClaimBountyV1(rules, claim.claimed, 'prime:' + bounty.id), null, 'une seule fois');
    assert.ok(!K.islesHuntOpenBountiesV1(rules, claim.claimed, island).some(b => b.id === bounty.id), 'rendue');
  }
  for (const b of STORY.bounties.list.filter(item => item.clan)) {
    const type = LIVING.people.types[b.type];
    assert.deepEqual([b.health, b.damage], [Math.round(type.health * 1.8), Math.round(type.damage * 1.27)], b.id);
  }
  const passeur = STORY.bounties.list.find(b => b.id === 'le-passeur');
  for (const zone of ['6.2', '6.3', '6.5']) assert.ok(!passeur.zones.includes(zone), 'jamais au zoo ni aux parcs');
});

const SCENES = await json('islesStoryScenesV2'), FIN = await json('islesStoryScenesFinV1');
const SCENE_RULES = {...SCENES, scenes: [...SCENES.scenes, ...FIN.scenes]};
const FIN_P = p({flags: ['siegeDone', 'haleArcEnded', 'vashtarKept'], primes: ['doc', 'skov', 'spark', 'le-banni', 'le-guetteur-de-la-lande', 'corwin-ashby',
  'l-effaceur', 'predicateur', 'torres', 'lourd'], cordonStage: 5});

test('dénouement : le drapeau longueChasseClose n’est dû qu’une fois, quand CH-15 est clos', () => {
  assert.equal(RULES.denouement.flag, 'longueChasseClose');
  assert.equal(RULES.denouement.scene, 'I-SC-14');
  assert.equal(K.islesFilDenouementDuV1(RULES, p({flags: ['siegeDone']})), null, 'campagne en cours');
  assert.equal(K.islesFilDenouementDuV1(RULES, {...FIN_P, primes: FIN_P.primes.slice(0, 9)}), null, 'neuf primes ne suffisent pas');
  assert.equal(K.islesFilDenouementDuV1(RULES, FIN_P), 'longueChasseClose');
  assert.equal(K.islesFilDenouementDuV1(RULES, {...FIN_P, flags: [...FIN_P.flags, 'longueChasseClose']}), null, 'déjà levé');
});

test('scène finale I-SC-14 : hors des treize scènes de la Bible, déclenchée par le drapeau du dénouement, close à l’autel', () => {
  assert.equal(SCENES.scenes.length, 13, 'les treize scènes de la Bible restent seules dans leur fichier');
  assert.deepEqual(FIN.scenes.map(scene => scene.id), ['I-SC-14']);
  const scene = FIN.scenes[0];
  assert.deepEqual(scene.trigger, {type: 'flag', flag: RULES.denouement.flag});
  for (const beat of scene.beats) if (beat.kind === 'line') assert.equal(beat.speaker, 'Sœur-de-Pierre');
  const timed = scene.beats.reduce((sum, beat) => sum + (beat.kind === 'await' ? 0 : beat.seconds), 0);
  assert.ok(timed <= scene.durationSeconds);
  assert.ok(!/enfant/i.test(JSON.stringify(scene)));
  let state = K.createIslesStoryScenesStateV2();
  let out = K.stepIslesStoryScenesV2(SCENE_RULES, state, [{type: 'at', anchor: 'autel', meters: 10}], 0);
  assert.equal(out.state.active, null, 'rien sans le drapeau');
  out = K.stepIslesStoryScenesV2(SCENE_RULES, out.state, [{type: 'flag', flag: 'longueChasseClose'}, {type: 'at', anchor: 'autel', meters: 5000}], 0);
  assert.equal(out.state.active?.scene, 'I-SC-14', 'le drapeau du dénouement la lance');
  out = K.stepIslesStoryScenesV2(SCENE_RULES, out.state, [{type: 'at', anchor: 'autel', meters: 5000}], 1);
  assert.equal(out.state.active?.scene, 'I-SC-14', 'loin de l’autel, elle attend le chasseur sans s’interrompre');
  state = out.state;
  const shown = [];
  for (let i = 0; i < 400 && !state.done.includes('I-SC-14'); i++) {
    const events = i % 3 === 0 ? [{type: 'at', anchor: 'autel', meters: 10}, {type: 'interact', tag: 'autel'}] : [];
    out = K.stepIslesStoryScenesV2(SCENE_RULES, state, events, 1); state = out.state; shown.push(...out.events);
  }
  assert.ok(state.done.includes('I-SC-14'), 'jouée jusqu’au bout');
  assert.ok(state.flags.includes('longueChasseDite'));
  assert.deepEqual(shown.find(e => e.type === 'sceneEnded')?.codex, ['La Longue Chasse']);
});
