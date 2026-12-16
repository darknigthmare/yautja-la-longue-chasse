import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesStoryEventsV2";
export * from "./app/game/isles/islesStoryAnnexesV2";
export * from "./app/game/isles/islesStoryHuntV2";
export * from "./app/game/isles/islesStoryCableCarV2";
export * from "./app/game/isles/islesStoryTribunalV2";
export * from "./app/game/isles/islesStoryBossSimV2";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const S = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name + '.json', 'utf8'));
const rules = await json('islesStoryAnnexesV2'), story = await json('islesStoryV2');
const living = await json('islesLivingWorldV1'), archipelago = await json('islesArchipelagoV1'), hunt = await json('islesArchipelagoHuntV1');
const free = await json('islesFreeHuntV1'), missions = await json('islesMissionsV1'), bossData = await json('islesBossesV1');
const fiches = await readFile('docs/campagne/ISLES_FICHES_MISSIONS_20261122.md', 'utf8');
const production = await readFile('docs/campagne/ISLES_PRODUCTION_COMPLETE_20261121.md', 'utf8');

const zoneIds = new Set([...archipelago.islands, archipelago.chain, ...archipelago.islets].flatMap(island => (island.zones ?? []).map(zone => zone.id)));
for (const rig of archipelago.seaZone.rigs) zoneIds.add(rig.id);
const annexOf = id => rules.annexes.find(annex => annex.id === id);
const OPEN = {reputation: 10, missionsDone: {'I-MP-05': 'done'}};
const fresh = () => S.createIslesStoryAnnexesStateV2();
/** Feeds lists of events one step at a time; returns the last state and every event shown. */
function feed(state, steps, ctx = OPEN, dt = 1) {
  const shown = [];
  for (const events of steps) { const out = S.stepIslesStoryAnnexesV2(rules, state, ctx, events, dt); state = out.state; shown.push(...out.events); }
  return {state, shown};
}
const times = (n, event) => Array.from({length: n}, () => [event]);
const effectsOf = shown => shown.filter(event => event.type === 'effects').map(event => event.effects);
const typesOf = shown => shown.map(event => event.type);

// ——— Side missions ———

test('the data holds I-AN-01 to I-AN-30 and I-AN-40 to I-AN-42, under the titles of the Bible', () => {
  assert.deepEqual(rules.annexes.map(annex => annex.id), Array.from({length: 30}, (_, i) => 'I-AN-' + String(i + 1).padStart(2, '0')));
  assert.deepEqual(rules.repeatables.map(item => item.id), ['I-AN-40', 'I-AN-41', 'I-AN-42']);
  const plain = fiches.replaceAll('*', '');
  for (const annex of rules.annexes) {
    const row = plain.split('\n').find(line => line.startsWith('| ' + annex.id + ' | ' + annex.title + ' |'));
    assert.ok(row, annex.id + ' « ' + annex.title + ' » est dans la fiche');
    assert.ok(row.toLowerCase().includes(annex.objective.text.replace(/\.$/, '').split(' : ')[0].toLowerCase().slice(0, 12)) || annex.id === 'I-AN-14' || annex.id === 'I-AN-12',
      annex.id + ' : objectif de la fiche (« ' + annex.objective.text + ' »)');
    if (annex.delegate) continue;
    assert.ok(annex.steps.some(step => step.highlight), annex.id + ' a son moment fort');
    assert.ok(annex.reward.honor > 0 && annex.reward.bonusHonor >= 0);
  }
  for (const item of rules.repeatables) assert.ok(production.includes('| ' + item.id + ' | ' + item.title + ' | ' + item.content), item.id);
  assert.deepEqual(rules.repeatables.map(item => item.count), [3, 12, 9]);
});

test('what the data names exists: zones, people, species, vehicles, anchors, events', () => {
  for (const [id, anchor] of Object.entries(rules.anchors)) assert.ok(zoneIds.has(anchor.zone), id + ' : zone ' + anchor.zone);
  for (const pattern of S.islesStoryPatternsOfV2(rules)) {
    assert.ok(S.ISLES_STORY_EVENT_TYPES_V2.includes(pattern.type), pattern.type);
    if (pattern.anchor !== undefined) assert.ok(rules.anchors[pattern.anchor], 'ancre ' + pattern.anchor);
  }
  for (const annex of rules.annexes) {
    const tags = new Set(annex.cast.map(cast => cast.tag));
    for (const cast of annex.cast) {
      assert.ok(rules.anchors[cast.anchor], annex.id + ' : ancre ' + cast.anchor);
      if (cast.kind === 'person') assert.ok(living.people.types[cast.type], annex.id + ' : type ' + cast.type);
      if (cast.kind === 'animal') assert.ok(living.species[cast.type], annex.id + ' : espèce ' + cast.type);
      if (cast.kind === 'vehicle') assert.ok(living.transports[cast.type], annex.id + ' : véhicule ' + cast.type);
      if (cast.character) assert.equal(rules.characters.find(item => item.id === cast.character)?.annex, annex.id);
    }
    for (const step of annex.steps) {
      const pattern = step.until ?? step.while;
      for (const tag of pattern?.tag === undefined ? [] : [pattern.tag].flat()) assert.ok(tags.has(tag), annex.id + ' : tag ' + tag);
      assert.ok(step.until || step.seconds !== undefined || step.options, annex.id + ' : une étape finit');
      for (const option of Object.values(step.options ?? {})) assert.ok(option.next === 'end' || option.next < annex.steps.length);
    }
    if (!annex.delegate) assert.ok(S.islesStoryAnnexAnchorsV2(rules, annex.id).length > 0, annex.id + ' a un lieu');
  }
});

test('the code: no child anywhere, and nobody unarmed or protected is ever a step to kill', () => {
  const children = ['lyceen'];
  for (const annex of rules.annexes) {
    const unarmed = new Set(annex.cast.filter(cast => cast.kind === 'person' && !living.people.types[cast.type].armed).map(cast => cast.tag));
    assert.ok(!annex.cast.some(cast => children.includes(cast.type)), annex.id);
    const kills = [...annex.steps.map(step => step.until), ...(annex.interrupts ?? []).map(item => item.on)].filter(pattern => pattern?.type === 'killed');
    for (const pattern of kills) for (const tag of [pattern.tag ?? []].flat()) assert.ok(!unarmed.has(tag), annex.id + ' : ' + tag + ' est désarmé');
  }
  for (const character of rules.characters.filter(item => item.protected)) {
    assert.ok(!living.people.types[character.type].armed, character.id);
    assert.ok(annexOf(character.annex).objective.lostOn.some(pattern => pattern.type === 'hurt' && pattern.tag === character.id) || character.id === 'lenk', character.id + ' : le blesser fait perdre');
  }
});

test('Rook, Vale, the Butcher, Lenk, Mokoena (and Ortiz, Old Tom) are the people of the Bible, each with its side mission', () => {
  const expected = {rook: 'I-AN-16', vale: 'I-AN-16', boucher: 'I-AN-17', lenk: 'I-AN-28', mokoena: 'I-AN-02', ortiz: 'I-AN-14', 'old-tom': 'I-AN-06'};
  assert.deepEqual(Object.fromEntries(rules.characters.map(item => [item.id, item.annex])), expected);
  for (const character of rules.characters) {
    assert.ok(production.split('\n').some(line => line.startsWith('| ' + character.pnj + ' |') && line.replaceAll('*', '').includes(character.name.replace('Shérif ', '').replace('Le Boucher', 'Le Boucher'))), character.pnj + ' ' + character.name);
    assert.ok(annexOf(character.annex).cast.some(cast => cast.character === character.id));
    for (const line of character.lines) assert.equal(line.proposed, true, 'les répliques ajoutées sont marquées proposées');
  }
  const people = S.islesStoryPeopleRulesV2(living.people, rules);
  const rook = people.types['story-rook'], mokoena = people.types['story-mokoena'];
  assert.deepEqual([rook.label, rook.health, rook.armed], ['Rook', 180, true]);
  assert.deepEqual([mokoena.label, mokoena.armed, mokoena.health], ['Dre Naledi Mokoena', false, living.people.types.archeologue.health]);
  assert.equal(living.people.types['story-rook'], undefined, 'les règles reçues ne sont pas modifiées');
  assert.deepEqual(S.islesStoryCharacterLineV2(rules, 'ortiz', 'duel'), {speaker: 'Shérif Lena Ortiz', text: 'Shérif du comté. Montre-toi.'});
  assert.equal(S.islesStoryCharacterLineV2(rules, 'lenk', 'seen'), null, 'Lenk sourit, il ne parle pas');
});

test('the cast of a side mission has ids that lead back to it', () => {
  const cast = S.islesStoryAnnexCastV2(rules, 'I-AN-02');
  assert.deepEqual(cast.map(item => [item.id, item.type]), [['an:I-AN-02:mokoena:0', 'story-mokoena'], ['an:I-AN-02:pilleur:0', 'braconnier']]);
  assert.equal(S.islesStoryAnnexCastV2(rules, 'I-AN-01').length, 9);
  assert.deepEqual(S.islesStoryCastOfIdV2('an:I-AN-01:cage:3'), {annex: 'I-AN-01', tag: 'cage', n: 3});
  for (const id of ['m:I-MP-03:2', 'an:I-AN-01:cage', 'an:I-AN-01:cage:x', 'prime:doc']) assert.equal(S.islesStoryCastOfIdV2(id), null);
});

test('I-AN-01 from its trigger to its reward; the objective lost only costs the bonus', () => {
  const annex = annexOf('I-AN-01'), near = {type: 'at', anchor: 'an01-camp', meters: 50}, cage = {type: 'interact', tag: 'cage'}, guard = {type: 'killed', tag: 'garde', by: 'hunter'};
  assert.deepEqual(feed(fresh(), [[{type: 'at', anchor: 'an01-camp', meters: 500}]]).shown, []);
  let {state, shown} = feed(fresh(), [[near]]);
  assert.deepEqual(typesOf(shown), ['started', 'step']);
  ({state, shown} = feed(state, times(4, cage)));
  assert.deepEqual(shown, []);
  assert.equal(S.islesStoryAnnexViewV2(rules, state, 'I-AN-01').progress, '4 / 5');
  ({state, shown} = feed(state, [[cage]]));
  assert.deepEqual(typesOf(shown), ['step', 'highlight']);
  assert.equal(shown[1].text, 'Les animaux libérés attaquent le camp.');
  const kept = feed(state, [[guard, guard], [guard, guard]]);
  assert.deepEqual(effectsOf(kept.shown), [{honor: annex.reward.honor + annex.reward.bonusHonor}]);
  assert.deepEqual(kept.state.done['I-AN-01'], {kept: true});
  const lost = feed(state, [[{type: 'killed', kind: 'animal', by: 'hunter'}], [guard, guard, guard, guard]]);
  assert.equal(lost.shown[0].type, 'objectiveLost');
  assert.deepEqual(effectsOf(lost.shown), [{honor: annex.reward.honor}]);
  assert.deepEqual(lost.state.done['I-AN-01'], {kept: false});
  // An animal killed by another animal loses nothing; a done mission never starts again.
  assert.deepEqual(feed(state, [[{type: 'killed', kind: 'animal', by: 'other'}]]).shown, []);
  assert.deepEqual(feed(kept.state, [[near]]).shown.filter(event => event.annex === 'I-AN-01'), []);
});

test('an objective that is the point of the mission fails it; a step may run out of time; the mission may start again', () => {
  const radio = {type: 'radio', topic: 'piste-verdant'}, at = {type: 'at', anchor: 'an03-piste', meters: 100};
  let {state, shown} = feed(fresh(), [[radio], [at]]);
  assert.equal(state.active['I-AN-03'].step, 1);
  const escaped = feed(state, [[{type: 'escaped', tag: 'avion'}]]);
  assert.deepEqual(typesOf(escaped.shown), ['failed']);
  assert.equal(escaped.state.active['I-AN-03'], undefined);
  assert.equal(escaped.state.done['I-AN-03'], undefined);
  const late = feed(state, times(annexOf('I-AN-03').steps[1].withinSeconds + 1, {type: 'time'}));
  assert.deepEqual(typesOf(late.shown), ['failed']);
  ({state, shown} = feed(escaped.state, [[radio], [at], [{type: 'destroyed', tag: 'avion'}]]));
  assert.equal(shown.at(-1).type, 'done');
  assert.equal(effectsOf(shown)[0].components, 3);
});

test('openings and triggers: reputation, a finished mission, a count of radio reports; the siege is played elsewhere', () => {
  const at14 = {type: 'at', anchor: 'an14-dustwater', meters: 100};
  assert.deepEqual(feed(fresh(), [[at14]], {reputation: 10, missionsDone: {}}).shown, [], 'I-AN-14 attend I-MP-05');
  assert.deepEqual(feed(fresh(), [[{type: 'at', anchor: 'an28-prison', meters: 100}]], {reputation: 8, missionsDone: {}}).shown, [], 'I-AN-28 attend le rang 9');
  const crime = {type: 'radio', topic: 'boucher-crime'};
  let {state, shown} = feed(fresh(), [[crime], [crime]]);
  assert.deepEqual([shown, state.triggers['I-AN-17']], [[], 2]);
  state = S.createIslesStoryAnnexesStateV2(JSON.parse(JSON.stringify(S.islesStoryAnnexesSaveV2(state))));
  ({state, shown} = feed(state, [[crime]]));
  assert.equal(shown[0].type, 'started');
  assert.equal(state.triggers['I-AN-17'], undefined);
  assert.deepEqual(feed(fresh(), [[{type: 'siege', status: 'briefing'}]]).shown, [], 'I-AN-30 : module du siège');
  assert.ok(annexOf('I-AN-30').delegate.module.includes('islesSiegeIronhookV1'));
});

test('an event that names another side mission is not counted', () => {
  const {state} = feed(fresh(), [[{type: 'at', anchor: 'an01-camp', meters: 50}], times(5, {type: 'interact', tag: 'cage'}).flat()]);
  assert.equal(state.active['I-AN-01'].step, 1);
  const other = feed(state, [times(4, {type: 'killed', tag: 'garde', annex: 'I-AN-03'}).flat()]);
  assert.equal(other.state.active['I-AN-01'].count, 0);
  const mine = feed(state, [times(4, {type: 'killed', tag: 'garde', annex: 'I-AN-01'}).flat()]);
  assert.ok(mine.state.done['I-AN-01']);
});

// ——— Sheriff Ortiz: alert and honour ———

/** I-AN-14 brought to the choice. */
function ortizChoice(flags = []) {
  const start = {...fresh(), flags};
  const near = {type: 'near', tag: 'ortiz', meters: 30}, annex = annexOf('I-AN-14');
  const out = feed(start, [[{type: 'at', anchor: 'an14-dustwater', meters: 100}], ...times(annex.steps[0].seconds, near)]);
  return out;
}

test('Ortiz: following her counts only while she is near; then she looks toward the hunter', () => {
  const annex = annexOf('I-AN-14');
  let {state} = feed(fresh(), [[{type: 'at', anchor: 'an14-dustwater', meters: 100}], ...times(20, {type: 'near', tag: 'ortiz', meters: 30})]);
  assert.equal(state.active['I-AN-14'].seconds, 20);
  ({state} = feed(state, [...times(30, {type: 'near', tag: 'ortiz', meters: 200}), ...times(10, {type: 'time'})]));
  assert.equal(state.active['I-AN-14'].seconds, 20, 'loin d’elle, le temps ne compte pas');
  const {shown} = ortizChoice();
  const awaited = shown.find(event => event.type === 'choiceAwaited');
  assert.equal(shown.find(event => event.type === 'highlight').text, annex.steps[1].highlight);
  assert.deepEqual(awaited.options.map(option => [option.id, option.available]), [['spare', true], ['honor', false], ['confront', true]]);
});

test('Ortiz spared: a little honour and one mark of alert less', () => {
  const {state} = ortizChoice(), option = annexOf('I-AN-14').steps[1].options.spare;
  const out = feed(state, [[{type: 'choice', annex: 'I-AN-14', choice: 'spare'}]]);
  assert.deepEqual(effectsOf(out.shown)[0], option.effects);
  assert.ok(option.effects.honor > 0 && option.effects.alert < 0);
  assert.deepEqual(out.state.done['I-AN-14'], {kept: true, choice: 'spare'});
  assert.ok(out.state.flags.includes('ortizSpared'));
});

test('Ortiz honoured: it needs the relic of the tower; she becomes Honoured and caps the alert of her island', () => {
  const without = feed(ortizChoice().state, [[{type: 'choice', annex: 'I-AN-14', choice: 'honor'}]]);
  assert.deepEqual(without.shown, [], 'sans l’objet de la vitrine, pas de don');
  const out = feed(ortizChoice(['haleVitrineRelic']).state, [[{type: 'choice', annex: 'I-AN-14', choice: 'honor'}]]);
  const effects = effectsOf(out.shown)[0], spare = annexOf('I-AN-14').steps[1].options.spare.effects;
  assert.deepEqual(effects.honored, ['ortiz']);
  assert.deepEqual(effects.alertCeiling, {island: 'redmesa', level: 1, while: 'ortizHonored'});
  assert.ok(effects.honor > spare.honor && effects.alert < spare.alert);
  assert.equal(out.state.done['I-AN-14'].choice, 'honor');
});

test('Ortiz confronted: the alert rises, the duel gives a trophy; shot without a challenge she gives none and the alert jumps', () => {
  const duel = feed(ortizChoice().state, [[{type: 'choice', annex: 'I-AN-14', choice: 'confront'}]]);
  assert.equal(effectsOf(duel.shown)[0].alert, 1);
  assert.equal(duel.state.active['I-AN-14'].step, 2);
  const won = feed(duel.state, [[{type: 'killed', tag: 'ortiz', by: 'hunter', weapon: 'blade'}]]);
  const prize = effectsOf(won.shown)[0];
  assert.deepEqual([prize.trophies.length, prize.alertAtLeast, prize.honor > 0], [1, 2, true]);
  assert.deepEqual(won.state.done['I-AN-14'], {kept: true, choice: 'confront'});
  const ambush = feed(ortizChoice().state, [[{type: 'killed', tag: 'ortiz', by: 'hunter'}]]);
  const cost = effectsOf(ambush.shown)[0];
  assert.deepEqual([cost.trophies, cost.honor, cost.alertAtLeast], [undefined, undefined, 3]);
  assert.ok(cost.alertAtLeast > prize.alertAtLeast);
  assert.ok(ambush.state.done['I-AN-14'] && ambush.state.flags.includes('ortizFallen'));
});

test('the gang war: one chief taken tells the radio; the other may flee, and the bonus is lost', () => {
  const start = feed(fresh(), [[{type: 'at', anchor: 'an16-midtown', meters: 200, night: true}], [{type: 'at', anchor: 'an16-midtown', meters: 30, night: true}]]);
  assert.deepEqual(feed(fresh(), [[{type: 'at', anchor: 'an16-midtown', meters: 200, night: false}]]).shown, [], 'de nuit seulement');
  const one = feed(start.state, [[{type: 'killed', tag: 'vale'}]]);
  assert.deepEqual(effectsOf(one.shown), [{flags: ['gangDecapitated']}]);
  const both = feed(one.state, [[{type: 'killed', tag: 'rook'}]]), annex = annexOf('I-AN-16');
  assert.equal(effectsOf(both.shown)[0].honor, annex.reward.honor + annex.reward.bonusHonor);
  const fled = feed(one.state, [[{type: 'escaped', tag: 'rook'}]]);
  assert.equal(effectsOf(fled.shown)[0].honor, annex.reward.honor);
  assert.deepEqual(fled.state.done['I-AN-16'], {kept: false});
});

test('the side missions are pure: same events, same result, and the state given is left as it was', () => {
  const script = [[{type: 'at', anchor: 'an01-camp', meters: 50}], times(5, {type: 'interact', tag: 'cage'}).flat(), [{type: 'flag', flag: 'x'}]];
  assert.deepEqual(feed(fresh(), script), feed(fresh(), script));
  const input = fresh(), frozen = JSON.stringify(input);
  feed(input, script);
  assert.equal(JSON.stringify(input), frozen);
  for (const junk of [null, 'x', [], {done: 3, triggers: 'a', flags: {}}]) assert.deepEqual(S.createIslesStoryAnnexesStateV2(junk), fresh());
});

// ——— Bounties, contracts, legendaries, the decisive prey ———

test('the twelve bounties of the Bible: the seven in place and the five added', () => {
  const bible = fiches.split('### 4.1 Primes (12)')[1].split('**Prime du clan')[0].split('\n').filter(line => line.startsWith('| ') && !line.startsWith('| Prime') && !line.startsWith('| ---')).map(line => line.split('|')[1].trim());
  assert.equal(bible.length, 12);
  const all = S.islesStoryHuntRulesV2(hunt, story, {reputation: 10, day: 0, night: true, flags: ['ironhookOpen']}).bounties.list;
  assert.deepEqual(all.filter(item => !item.outsider && !item.clan).map(item => item.name).sort(), [...bible].sort());
  assert.deepEqual(story.bounties.list.filter(item => !item.clan).map(item => item.name), ['Le Dentiste', 'Doc', 'Skov', 'Spark', 'Le Lieutenant']);
  for (const bounty of story.bounties.list) {
    const type = living.people.types[bounty.type];
    assert.ok(type?.armed, bounty.id + ' est armé');
    assert.deepEqual([bounty.health, bounty.damage], [Math.round(type.health * 1.8), Math.round(type.damage * 1.27)], bounty.id + ' : même majoration que les autres');
    for (const zone of bounty.zones) assert.ok(zoneIds.has(zone), bounty.id + ' : zone ' + zone);
  }
  const names = ctx => S.islesStoryHuntRulesV2(hunt, story, {reputation: 10, day: 0, ...ctx}).bounties.list.map(item => item.id);
  assert.ok(!names({night: false, flags: ['ironhookOpen']}).includes('le-lieutenant'), 'le Lieutenant sort la nuit');
  assert.ok(!names({night: true}).includes('le-lieutenant'), 'et seulement quand Ironhook est ouverte');
  assert.equal(hunt.bounties.list.length, 8, 'les données reçues ne sont pas modifiées');
});

test('a claimed bounty comes back with a new head after the days of the data, a little stronger', () => {
  const B = story.bounties, doc = B.list.find(item => item.id === 'doc'), ids = (claims, day) => S.islesStoryHuntRulesV2(hunt, story, {reputation: 1, day, claims}).bounties.list;
  const find = (claims, day, id) => ids(claims, day).find(item => item.id.startsWith(id));
  assert.equal(find({}, 0, 'doc').id, 'doc');
  assert.equal(find({doc: 3}, 3 + B.returnDays - 1, 'doc'), undefined, 'pas encore revenue');
  const second = find({doc: 3}, 3 + B.returnDays, 'doc');
  assert.deepEqual([second.id, second.name, second.health, second.reward], ['doc~2', 'Doc (nouvelle tête)', Math.round(doc.health * B.growth), Math.round(doc.reward * B.growth)]);
  const far = find(Object.fromEntries(Array.from({length: 8}, (_, i) => [S.islesStoryBountyIdV2('doc', i + 1), i * 10])), 200, 'doc');
  assert.deepEqual([far.id, far.health], ['doc~9', Math.round(doc.health * Math.pow(B.growth, B.maxGrowth))]);
  assert.equal(find({predicateur: 1}, 1 + B.returnDays, 'predicateur').id, 'predicateur~2', 'les primes déjà en place reviennent aussi');
});

test('contracts are drawn by reputation: fewer at rank 1, never fewer than three, more with the ranks', () => {
  const conditions = ['blade', 'night', 'dawnDusk', 'unseen', 'any', 'masked', 'eyeLevel'];
  const at = reputation => S.islesStoryHuntRulesV2(hunt, story, {reputation, day: 0}).contracts.templates.map(item => item.id);
  const verdant = reputation => S.islesStoryVerdantContractsV2(free.contracts, story, reputation).templates.map(item => item.id);
  for (let rank = 1; rank <= 10; rank++) {
    assert.ok(at(rank).length >= free.contracts.perDay && verdant(rank).length >= free.contracts.perDay, 'rang ' + rank);
    if (rank > 1) assert.ok(at(rank).length >= at(rank - 1).length && verdant(rank).length >= verdant(rank - 1).length);
  }
  assert.ok(!at(1).includes('armes-trois') && at(3).includes('armes-trois') && !at(7).includes('apex-invisible') && at(8).includes('apex-invisible'));
  assert.equal(at(10).length, hunt.contracts.templates.length + story.contracts.templates.length);
  assert.equal(verdant(10).length, free.contracts.templates.length + story.contracts.verdantTemplates.length);
  assert.equal(S.islesStoryVerdantContractsV2(free.contracts, story, 10).perDay, free.contracts.perDay);
  for (const id of Object.keys(story.contracts.gates)) assert.ok([...hunt.contracts.templates, ...free.contracts.templates].some(item => item.id === id), id);
  for (const template of [...story.contracts.templates, ...story.contracts.verdantTemplates]) {
    assert.ok(conditions.includes(template.condition) && template.reward >= 50 && template.reward <= 200, template.id);
    assert.equal(S.islesStoryHuntRulesV2(hunt, story, {reputation: 10, day: 0}).contracts.templates.find(item => item.id === template.id)?.minReputation, undefined);
  }
  for (const template of story.contracts.verdantTemplates) assert.ok(living.species[template.target], template.target);
});

test('the nine legendaries of the Bible appear under their condition only', () => {
  // Story ISLES-LOT-T: the entries of lot T (`lot`) follow the nine of the Bible and are checked in isles-lot-t-legendaires-v1.
  const list = story.legendaries.list.filter(item => !item.lot), known = new Set([...living.legendaries.map(item => item.id), free.legendary.id]);
  assert.deepEqual(list.map(item => item.pnj), Array.from({length: 9}, (_, i) => 'I-PNJ-' + (21 + i)));
  for (const item of list) {
    assert.ok(production.split('\n').some(line => line.startsWith('| ' + item.pnj + ' | ' + item.name + ' |') && line.includes(item.text)), item.name);
    if (item.existing) assert.ok(known.has(item.existing), item.existing);
  }
  const base = {hour: 12, night: false, moonless: false, alert: 0, weather: 'clair', tide: 'low', zone: null, hoursSinceRain: null, radio: {}, flags: []};
  const bible = {...story, legendaries: {...story.legendaries, list}};
  const now = more => S.islesStoryLegendariesNowV2(bible, {...base, ...more}).map(item => item.id);
  assert.deepEqual(now({}), []);
  assert.deepEqual(now({night: true, moonless: true, hour: 1}), ['roi-de-verdant']);
  assert.deepEqual(now({night: true, moonless: true, hour: 1, alert: 1}), []);
  assert.deepEqual(now({night: true, tide: 'high', hour: 1}), ['faucheuse-des-passes']);
  assert.deepEqual(now({zone: '14.2', hour: story.legendaries.duskHours[0]}), ['hales-pride']);
  assert.deepEqual(now({zone: '14.2', hour: story.legendaries.duskHours[1]}), []);
  assert.deepEqual(now({weather: 'brouillard', hour: 7}), ['mere-bayou']);
  assert.deepEqual(now({weather: 'brouillard', hour: 15}), []);
  assert.deepEqual(now({weather: 'tempete-de-sable'}), ['fantome-rouge']);
  assert.deepEqual(now({hoursSinceRain: 1}), ['gardien-du-barrage']);
  assert.deepEqual(now({hoursSinceRain: story.legendaries.afterRainHours + 1}), []);
  assert.deepEqual(now({weather: 'blizzard'}), ['blanc-silence']);
  assert.deepEqual(now({night: true, hour: 1, radio: {'boucher-crime': 3}}), ['boucher-de-calder']);
  assert.deepEqual(now({night: true, hour: 1, radio: {'boucher-crime': 2}}), []);
  assert.deepEqual(now({flags: ['siegeDone']}), ['le-caporal']);
  assert.deepEqual(S.islesStoryLegendariesNowV2(bible, {...base, weather: 'blizzard'}, 'verdant'), []);
});

test('Hale’s Pride is the decisive prey of I-MP-02: the mission cannot end without it', () => {
  const prey = story.decisivePrey, before = missions.list.find(item => item.id === 'I-MP-02');
  const with1 = S.islesStoryMissionRulesV2(missions, story), mission = with1.list.find(item => item.id === 'I-MP-02');
  assert.equal(mission.steps.length, before.steps.length + 1);
  const at = mission.steps.findIndex(step => step.kind === 'boss');
  assert.deepEqual([mission.steps[at].boss, mission.steps[at + 1].kind, at], ['hales-pride', 'leave', before.steps.length - 1]);
  assert.deepEqual(S.islesStoryMissionRulesV2(with1, story), with1, 'une seule fois');
  assert.deepEqual(with1.list.filter(item => item.id !== 'I-MP-02'), missions.list.filter(item => item.id !== 'I-MP-02'));
  assert.equal(before.steps.length, 4, 'les données reçues ne sont pas modifiées');
  const bosses = S.islesStoryBossRulesV2(bossData, story), lion = living.species.lion, legend = living.legendaries.find(item => item.id === prey.legendary);
  assert.deepEqual(Object.keys(bosses.bosses).sort(), ['hale', 'hales-pride', 'kost']);
  assert.equal(bossData.bosses['hales-pride'], undefined);
  assert.deepEqual([prey.boss.health, prey.boss.defeat.honor], [lion.health * legend.health, lion.honor * legend.honor]);
  assert.ok(prey.boss.phases.every(phase => phase.attacks.every(attack => attack.damage <= Math.ceil(lion.damage * legend.damage) + 1)));
  assert.ok(prey.boss.phases.every(phase => phase.damageTaken.blade > phase.damageTaken.plasma), 'le corps à corps paie');
  assert.ok(S.islesStoryLegendaryHeldV2(story, 'hales-pride', {}) && !S.islesStoryLegendaryHeldV2(story, 'hales-pride', {'I-MP-02': 'done'}) && !S.islesStoryLegendaryHeldV2(story, 'vieille-griffe', {}));
  assert.deepEqual(S.islesStoryDecisivePreyBonusV2(story, 'blade'), {honor: prey.bladeBonusHonor, text: 'Hale\'s Pride pris au corps à corps : honneur + ' + prey.bladeBonusHonor + '.'});
  assert.equal(S.islesStoryDecisivePreyBonusV2(story, 'plasma'), null);
});

// ——— The cable car ———

const CAR = story.cableCar, LINE = {from: {x: 0, y: 14, z: 0}, to: {x: 600, y: 190, z: 800}};
/** Steps the cabin `seconds`, by tenths. */
function ride(state, seconds, fight = false) {
  const events = [];
  for (let t = 0; t < seconds - 1e-9; t += 0.1) { const out = S.stepIslesStoryCableCarV2(CAR, state, LINE, {fight}, 0.1); state = out.state; events.push(...out.events); }
  return {state, events};
}

test('the cabin of the data is the cable car of the living world, on its line of Hollowpine', () => {
  const car = living.transports.telepherique, line = living.lines.find(item => item.id === CAR.line);
  assert.deepEqual([CAR.speed, CAR.cabin.length, CAR.cabin.width, CAR.cabin.height, CAR.dwellSeconds], [car.speed, car.length, car.width, car.height, car.stopSeconds]);
  assert.deepEqual([line.kind, line.stops], ['telepherique', [CAR.from.zone, CAR.to.zone]]);
  const built = S.islesStoryCableLineV2(CAR, id => id === '2.6' ? {x: 0, z: 0} : id === '2.2' ? {x: 600, z: 800} : null, () => 5);
  assert.deepEqual(built, {from: {x: 0, z: 0, y: 5 + CAR.from.height}, to: {x: 600, z: 800, y: 5 + CAR.to.height}});
  assert.equal(S.islesStoryCableLineV2(CAR, () => null), null);
  assert.equal(S.islesStoryCableLengthV2(LINE), 1000);
});

test('the cabin waits, crosses, docks and comes back; in a fight it stops once over the void', () => {
  let {state, events} = ride(S.createIslesStoryCableCarV2(CAR), CAR.dwellSeconds);
  assert.deepEqual([events.map(event => event.type), state.t], [['departed'], 0]);
  assert.ok(S.islesStoryCabinPoseV2(CAR, S.createIslesStoryCableCarV2(CAR), LINE).docked);
  ({state} = ride(state, 10));
  assert.ok(Math.abs(state.t - 10 * CAR.speed / 1000) < 1e-9);
  // A fight aboard: the cabin stops at the fraction of the data, sways, and starts again when the fight ends.
  const fought = ride(state, 200, true);
  assert.deepEqual(fought.events.map(event => event.type).slice(0, 2), ['stoppedOverVoid', 'resumed']);
  const stopped = ride(state, (CAR.fight.stopAtFraction - state.t) * 1000 / CAR.speed + 1, true).state;
  assert.equal(stopped.t, CAR.fight.stopAtFraction);
  const pose = S.islesStoryCabinPoseV2(CAR, stopped, LINE);
  assert.ok(pose.stopped && !pose.docked && pose.y > 50, 'au-dessus du vide');
  assert.equal(ride(stopped, 5, true).state.t, stopped.t, 'arrêtée tant que le combat dure');
  assert.deepEqual(ride(stopped, 0.1, false).events, [{type: 'resumed'}]);
  const whole = ride(stopped, CAR.fight.stopSeconds + 0.2, true);
  assert.ok(whole.events.some(event => event.type === 'resumed') && whole.state.t > stopped.t, 'au plus le temps des données');
  assert.ok(!ride(whole.state, 30, true).events.some(event => event.type === 'stoppedOverVoid'), 'une seule fois par trajet');
  // Without a fight it never stops; it docks at the top and turns back.
  const top = ride(state, 1000 / CAR.speed + 1);
  assert.deepEqual(top.events.map(event => event.type), ['docked']);
  assert.deepEqual([top.state.t, top.state.direction, top.events[0].station], [1, -1, 'to']);
  const back = ride(top.state, CAR.dwellSeconds + 1000 / CAR.speed + 1);
  assert.deepEqual([back.events.map(event => event.type), back.state.t, back.state.direction], [['departed', 'docked'], 0, 1]);
});

test('the rule of position: who is aboard is carried by the cabin, and stays where he stands in it', () => {
  const start = ride(S.createIslesStoryCableCarV2(CAR), CAR.dwellSeconds).state, later = ride(start, 20).state;
  const a = S.islesStoryCabinPoseV2(CAR, start, LINE), b = S.islesStoryCabinPoseV2(CAR, later, LINE), local = {u: 1.5, v: -0.8, level: 'floor'};
  const before = S.islesStoryCabinToWorldV2(CAR, a, local), after = S.islesStoryCabinToWorldV2(CAR, b, local);
  assert.ok(Math.abs(Math.hypot(after.x - before.x, after.z - before.z) - 20 * CAR.speed) < 1e-6, 'il avance avec la cabine');
  const again = S.islesStoryCabinToLocalV2(CAR, b, after);
  assert.ok(Math.abs(again.u - local.u) < 1e-9 && Math.abs(again.v - local.v) < 1e-9 && again.level === 'floor');
  const roof = S.islesStoryCabinToWorldV2(CAR, b, {...local, level: 'roof'});
  assert.equal(roof.y - after.y, CAR.cabin.height);
  assert.equal(S.islesStoryCabinToLocalV2(CAR, b, roof).level, 'roof');
  assert.ok(b.y < 14 + (190 - 14) * later.t, 'le câble pend sous la ligne droite');
  assert.equal(S.islesStoryCabinDistanceV2(CAR, {u: 0, v: 0, level: 'floor'}, {u: 0, v: 0, level: 'roof'}), CAR.cabin.height);
  assert.equal(S.islesStoryCabinDistanceV2(CAR, {u: -1.5, v: 0, level: 'floor'}, {u: 1.5, v: 0, level: 'floor'}), 3);
});

test('inside, the walls hold; on the roof one falls past the edge, unless a hunter grips it', () => {
  const halfL = CAR.cabin.length / 2, halfW = CAR.cabin.width / 2, m = CAR.cabin.wallMargin;
  const pushed = S.islesStoryCabinMoveV2(CAR, {u: 0, v: 0, level: 'floor'}, 9, -9);
  assert.deepEqual(pushed, {local: {u: halfL - m, v: -halfW + m, level: 'floor'}, fell: false, gripped: false});
  assert.ok(S.islesStoryCabinInsideV2(pushed.local) && !S.islesStoryCabinInsideV2({u: 0, v: 0, level: 'roof'}));
  const roof = {u: halfL - 0.2, v: 0, level: 'roof'};
  assert.deepEqual(S.islesStoryCabinMoveV2(CAR, roof, 0.1, 0), {local: {u: halfL - 0.1, v: 0, level: 'roof'}, fell: false, gripped: false});
  assert.equal(S.islesStoryCabinMoveV2(CAR, roof, 0.5, 0).fell, true, 'un homme tombe');
  assert.deepEqual(S.islesStoryCabinMoveV2(CAR, roof, 0.5, 0, {grip: true}), {local: {u: halfL, v: 0, level: 'roof'}, fell: false, gripped: true});
  assert.equal(S.islesStoryCabinMoveV2(CAR, roof, 0.2 + CAR.gripMeters + 0.1, 0, {grip: true}).fell, true, 'trop loin pour s’agripper');
  assert.deepEqual([S.islesStoryCabinFallV2(CAR, CAR.fall.safeMeters), S.islesStoryCabinFallV2(CAR, CAR.fall.safeMeters + 10), S.islesStoryCabinFallV2(CAR, CAR.fall.lethalMeters)],
    [{damage: 0, lethal: false}, {damage: 10 * CAR.fall.damagePerMeter, lethal: false}, {damage: Infinity, lethal: true}]);
});

test('boarding: through the door at a station, by a leap onto the roof under way', () => {
  const docked = S.islesStoryCabinPoseV2(CAR, S.createIslesStoryCableCarV2(CAR), LINE);
  const beside = S.islesStoryCabinToWorldV2(CAR, docked, {u: 0, v: CAR.cabin.width / 2 + 1, level: 'floor'});
  const entered = S.islesStoryCabinBoardV2(CAR, docked, beside);
  assert.ok(Math.abs(entered.u) < 1e-9 && Math.abs(entered.v - (CAR.cabin.width / 2 - CAR.cabin.wallMargin)) < 1e-9 && entered.level === 'floor');
  assert.equal(S.islesStoryCabinBoardV2(CAR, docked, {x: docked.x + 40, y: docked.y, z: docked.z}), null);
  const moving = S.islesStoryCabinPoseV2(CAR, ride(S.createIslesStoryCableCarV2(CAR), CAR.dwellSeconds + 5).state, LINE);
  const besideMoving = S.islesStoryCabinToWorldV2(CAR, moving, {u: 0, v: CAR.cabin.width / 2 + 1, level: 'floor'});
  assert.equal(S.islesStoryCabinBoardV2(CAR, moving, besideMoving), null, 'en marche, pas par la porte');
  const above = S.islesStoryCabinToWorldV2(CAR, moving, {u: 1, v: 0.5, level: 'roof'});
  const landed = S.islesStoryCabinBoardV2(CAR, moving, above, {leap: true});
  assert.ok(Math.abs(landed.u - 1) < 1e-9 && Math.abs(landed.v - 0.5) < 1e-9 && landed.level === 'roof');
  assert.equal(S.islesStoryCabinBoardV2(CAR, moving, besideMoving, {leap: true}), null, 'un saut à côté du toit manque la cabine');
});

// ——— The judgment of the clan ———

const T = story.tribunal, AT_ALTAR = {type: 'at', anchor: 'tribunal-autel', meters: 5};
const HEARING = T.hearing.reduce((sum, line) => sum + line.seconds, 0);
/** Runs the case through steps of {events, day, dt}; checks every change of status against the table. */
function judge(state, steps, record = {faults: 1, flags: [T.flag]}) {
  const shown = [];
  for (const step of steps) {
    const out = S.stepIslesStoryTribunalV2(T, state, {day: step.day ?? 0, ...record}, step.events ?? [], step.dt ?? 0);
    if (out.state.status !== state.status) assert.ok(S.ISLES_STORY_TRIBUNAL_TRANSITIONS_V2[state.status].includes(out.state.status), state.status + ' → ' + out.state.status);
    state = out.state; shown.push(...out.events);
  }
  return {state, shown};
}
const toVerdict = (record, day = 0) => judge(S.createIslesStoryTribunalV2(), [{}, {events: [AT_ALTAR], day}, {dt: HEARING, day}], record);

test('the flag opens a case: a summons, the altar closed, a hearing at the altar of Verdant', () => {
  assert.ok(zoneIds.has(T.altar.zone));
  assert.deepEqual(S.islesStoryTribunalAnchorsV2(T), {'tribunal-autel': T.altar});
  assert.equal(bossData.bosses.hale.choice.options.finish.flags.includes(T.flag), true, 'le drapeau est celui de la fin « L’achever »');
  const none = judge(S.createIslesStoryTribunalV2(), [{}], {faults: 3, flags: []});
  assert.deepEqual([none.state.status, none.shown, S.islesStoryTribunalAltarClosedV2(none.state)], ['none', [], false]);
  let {state, shown} = judge(S.createIslesStoryTribunalV2(), [{events: [{type: 'flag', flag: T.flag}]}], {faults: 1, flags: []});
  assert.deepEqual([state.status, shown[0].type, S.islesStoryTribunalAltarClosedV2(state)], ['summoned', 'summoned', true]);
  ({state, shown} = judge(state, [{events: [{type: 'at', anchor: 'tribunal-autel', meters: T.hearingMeters + 1}]}, {events: [AT_ALTAR]}]));
  assert.deepEqual(shown.map(event => event.type), ['hearingOpened', 'line']);
  ({state, shown} = judge(state, [{dt: T.hearing[0].seconds}]));
  assert.deepEqual(shown.map(event => event.text), [T.hearing[1].text]);
  assert.equal(state.status, 'hearing');
});

test('a first fault is a blame: honour lost, the altar silent for the days of the data, then the case is closed', () => {
  const {state, shown} = toVerdict({faults: 1, flags: [T.flag]});
  const verdict = shown.find(event => event.type === 'verdict');
  assert.deepEqual([state.status, verdict.verdict, verdict.severity], ['blamed', 'blame', 1]);
  assert.deepEqual(shown.filter(event => event.type === 'effects').map(event => event.effects), [{honor: T.blame.honor}]);
  assert.ok(T.blame.honor < 0 && !S.islesStoryTribunalExiledV2(state));
  assert.equal(judge(state, [{day: T.blame.altarClosedDays - 1}]).state.status, 'blamed');
  const closed = judge(state, [{day: T.blame.altarClosedDays}]);
  assert.deepEqual([closed.state.status, S.islesStoryTribunalAltarClosedV2(closed.state)], ['closed', false]);
  assert.deepEqual(judge(closed.state, [{events: [{type: 'flag', flag: T.flag}]}]).shown, [], 'une affaire close ne se rouvre pas');
});

test('a second fault is an ordeal of reparation: the designated prey gives a rank back, the deadline brings exile', () => {
  const {state, shown} = toVerdict({faults: 2, flags: [T.flag]}), record = {faults: 2, flags: [T.flag]};
  assert.deepEqual([state.status, shown.find(event => event.type === 'verdict').verdict], ['reparation', 'reparation']);
  const prey = {type: 'killed', by: 'hunter', kind: 'animal', apex: true, weapon: 'blade', cloaked: false};
  for (const wrong of [{weapon: 'plasma'}, {cloaked: true}, {apex: false}, {by: 'other'}]) assert.equal(judge(state, [{events: [{...prey, ...wrong}]}], record).state.status, 'reparation');
  const done = judge(state, [{events: [prey], day: 2}], record);
  assert.deepEqual(done.shown.map(event => event.type), ['effects', 'closed']);
  assert.deepEqual(done.shown[0].effects, {reputation: T.reparation.restoreReputation});
  assert.equal(judge(state, [{day: T.reparation.days}], record).state.status, 'reparation');
  const failed = judge(state, [{day: T.reparation.days + 1}], record);
  assert.deepEqual([failed.state.status, S.islesStoryTribunalExiledV2(failed.state)], ['exiled', true]);
  assert.deepEqual(failed.shown[0].effects, {flags: [T.exile.flag]});
});

test('three faults are exile: Bad Blood of the Isles until the hunt of redemption; never outright for one act', () => {
  const {state, shown} = toVerdict({faults: 3, flags: [T.flag]});
  assert.deepEqual([state.status, shown.find(event => event.type === 'verdict').verdict], ['exiled', 'exile']);
  assert.deepEqual(shown.find(event => event.type === 'effects').effects, {flags: [T.exile.flag]});
  assert.ok(production.includes('| ' + T.exile.redemption + ' | Chasse de rachat'));
  assert.equal(judge(state, [{day: 400}], {faults: 3, flags: [T.flag]}).state.status, 'exiled');
  const back = judge(state, [{events: [{type: 'flag', flag: T.exile.redeemedFlag}]}], {faults: 3, flags: [T.flag]});
  assert.equal(back.state.status, 'closed');
  assert.notEqual(toVerdict({faults: 1, flags: [T.flag]}).state.status, 'exiled');
  assert.notEqual(toVerdict({faults: 0, flags: [T.flag]}).state.status, 'exiled');
});

test('circumstances weigh: the weapon returned lightens the verdict, coming late makes it heavier', () => {
  const sev = (faults, flags, late) => S.islesStoryTribunalSeverityV2(T, {faults, flags}, late);
  assert.deepEqual([sev(2, []), sev(2, ['weaponReturned']), sev(1, ['weaponReturned', 'ortizHonored']), sev(1, [], true), sev(2, ['ortizFallen'])], [2, 1, 1, 1 + T.lateWeight, 2]);
  assert.deepEqual([1, 2, 3, 9].map(value => S.islesStoryTribunalVerdictV2(T, value)), ['blame', 'reparation', 'exile', 'exile']);
  const light = toVerdict({faults: 2, flags: [T.flag, 'weaponReturned']});
  assert.equal(light.state.status, 'blamed');
  assert.equal(light.shown.find(event => event.type === 'verdict').circumstances.length, 1);
  assert.equal(toVerdict({faults: 1, flags: [T.flag]}, T.summonsDays).state.status, 'blamed');
  assert.equal(toVerdict({faults: 1, flags: [T.flag]}, T.summonsDays + 1).state.status, 'reparation', 'en retard');
});

test('the case is kept in the profile; a hearing cut short starts again from the summons', () => {
  const {state} = toVerdict({faults: 2, flags: [T.flag]});
  assert.deepEqual(S.createIslesStoryTribunalV2(JSON.parse(JSON.stringify(state))), state);
  const hearing = judge(S.createIslesStoryTribunalV2(), [{}, {events: [AT_ALTAR]}]).state;
  assert.equal(S.createIslesStoryTribunalV2(hearing).status, 'summoned');
  for (const junk of [null, 4, [], {status: 'x', day: -3, verdict: 'y'}]) assert.deepEqual(S.createIslesStoryTribunalV2(junk), {status: 'none', day: 0, seconds: 0, line: 0, severity: 0, verdict: null});
});

// ——— Boss fights, simulated ———

const SIM = story.bossSim, BOSSES = S.islesStoryBossRulesV2(bossData, story);

test('the simulated hunter is the hunter of the game', () => {
  for (const [key, value] of Object.entries(SIM.hunter)) if (key !== 'speed') assert.equal(value, free.player[key], key);
  for (const id of Object.keys(SIM.scenarios)) assert.ok(BOSSES.bosses[id], id);
  assert.deepEqual(Object.keys(SIM.scenarios).sort(), Object.keys(BOSSES.bosses).sort(), 'chaque boss a son scénario');
  assert.equal(SIM.scenarios.hale.heat, true, 'Hale se combat dans le froid');
});

test('a simulated fight is deterministic: same seed, same fight; other seeds, other fights', () => {
  const fight = seed => S.simulateIslesStoryBossFightV2(BOSSES, SIM, 'kost', 'adroit', seed);
  assert.deepEqual(fight(7), fight(7));
  assert.ok(new Set([1, 2, 3, 4, 5, 6].map(seed => fight(seed).damageTaken)).size > 1);
  assert.deepEqual(S.simulateIslesStoryBossV2(BOSSES, SIM, 'hale', 'adroit', 6), S.simulateIslesStoryBossV2(BOSSES, SIM, 'hale', 'adroit', 6));
  assert.throws(() => S.simulateIslesStoryBossFightV2(BOSSES, SIM, 'inconnu', 'adroit', 1), /boss inconnu/);
  assert.throws(() => S.simulateIslesStoryBossFightV2(BOSSES, SIM, 'kost', 'inconnu', 1), /profil inconnu/);
  const one = fight(1);
  assert.ok(one.seconds > 0 && one.seconds <= SIM.maxSeconds && one.damageShare === one.damageTaken / SIM.hunter.health);
});

test('every boss costs a careless hunter more than a skilled one, and none is a fight nobody wins', () => {
  for (const id of Object.keys(BOSSES.bosses)) {
    const verdict = S.islesStoryBossVerdictV2(BOSSES, SIM, id);
    assert.equal(verdict.skilled.fights, SIM.seeds);
    assert.equal(verdict.skilled.wins + verdict.skilled.losses + verdict.skilled.timeouts, SIM.seeds);
    assert.equal(verdict.skilled.timeouts + verdict.careless.timeouts, 0, id + ' : aucun combat sans fin');
    assert.ok(verdict.skilled.wins > 0, id + ' peut être battu');
    assert.ok(verdict.careless.meanDamageShare > verdict.skilled.meanDamageShare, id + ' : l’imprudence se paie');
    assert.equal(verdict.reasons.length === 0, verdict.beatable && verdict.dangerous, id + ' : une raison par critère manqué');
    assert.ok(verdict.dangerous, id + ' est dangereux : ' + verdict.reasons.join(' ; '));
  }
});

test('Kost and Hale’s Pride pass both criteria', () => {
  for (const id of ['kost', 'hales-pride']) {
    const verdict = S.islesStoryBossVerdictV2(BOSSES, SIM, id);
    assert.ok(verdict.beatable && verdict.dangerous, id + ' : ' + verdict.reasons.join(' ; '));
  }
});

test('le câble du téléphérique : des portées sous la même flèche que la cabine, seulement près du chasseur', () => {
  const near = {x: 300, z: 400};
  const spans = S.islesStoryCableSpansV2(CAR, LINE, near, 100, 10);
  assert.ok(spans.length > 10 && spans.length < 30, 'portées proches seulement : ' + spans.length);
  for (const span of spans) {
    assert.ok(Math.hypot(span.x - near.x, span.z - near.z) <= 100);
    assert.ok(span.length >= 10 && span.length < 11);
    assert.ok(Math.abs(span.facing - Math.atan2(600, 800)) < 1e-9, 'le câble suit la ligne');
  }
  // The cabin hangs from the cable: at mid-line the cable runs cabin height + 1.2 m above the cabin floor.
  const mid = S.islesStoryCabinPoseV2(CAR, {t: 0.5, direction: 1, dwell: 0, stop: 0, stopUsed: false, seconds: 0}, LINE);
  const middle = spans.reduce((best, span) => Math.hypot(span.x - mid.x, span.z - mid.z) < Math.hypot(best.x - mid.x, best.z - mid.z) ? span : best);
  assert.ok(Math.abs(middle.y - (mid.y + CAR.cabin.height + 1.2)) < 1, "à une demi-portée près");
  // The cable climbs toward the upper station.
  const first = S.islesStoryCableSpansV2(CAR, LINE, LINE.from, 30, 10)[0], last = S.islesStoryCableSpansV2(CAR, LINE, LINE.to, 30, 10).at(-1);
  assert.ok(first.pitch < 0 || first.pitch < last.pitch, 'la flèche, puis la montée');
  assert.ok(last.pitch > 0);
});
