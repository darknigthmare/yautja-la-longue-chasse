import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesSeasonEventsV1";
export * from "./app/game/isles/islesEventsV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const EVENTS = JSON.parse(await readFile('app/game/data/islesSeasonEventsV1.json', 'utf8'));
const seasons = JSON.parse(await readFile('app/game/data/islesSeasonsV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const PEOPLE = living.people, SEED = source.seed, FORCED = 1000;
const ruleOf = id => EVENTS.list.find(rule => rule.id === id);
const zonesOf = islandId => [...source.islands, ...source.islets].find(island => island.id === islandId)?.zones.map(zone => zone.id) ?? [];
const allZones = new Set([...source.islands, ...source.islets].flatMap(island => (island.zones ?? []).map(zone => zone.id)));
const layersOf = rule => [rule.standing, ...(rule.surge?.phases ?? []).map(phase => phase.effects)].filter(Boolean);
/** The events with one strong time forced at FORCED, at the share `at` of its length. */
const forced = (id, at, context = {}) => F.islesSeasonEventsActiveV1(EVENTS, FORCED + at * ruleOf(id).surge.hours, SEED, {...context, forcedAt: {[id]: FORCED}});

test('the data: the hurricane, the mutiny, the fire of Grayhaven and the wheel name known islands, zones, types, weathers, transports and roads', () => {
  assert.deepEqual(EVENTS.list.map(rule => rule.id), ['ouragan', 'mutinerie', 'cendres', 'grande-roue']);
  assert.deepEqual([...EVENTS.forceable].sort(), EVENTS.list.map(rule => rule.id).sort());
  const roadKinds = new Set(Object.values(living.islands).flatMap(island => island.roads ?? []));
  for (const rule of EVENTS.list) {
    assert.ok(rule.label && rule.start && rule.end && rule.surge, rule.id);
    if (rule.season !== null) assert.ok(seasons.list.some(season => season.id === rule.season && season.worldEvent === rule.id), rule.id + ' : saison');
    for (const island of rule.islands) assert.ok(PEOPLE.islands[island], rule.id + ' : île ' + island);
    const {surge} = rule;
    assert.ok(surge.chance > 0 && surge.chance < 1 && surge.hours > 0 && surge.startHour >= 0 && surge.startHour < 24 && surge.start && surge.end);
    assert.equal(surge.phases[0].from, 0);
    surge.phases.forEach((phase, i) => assert.ok(phase.id && phase.text && phase.from < 1 && (i === 0 || phase.from > surge.phases[i - 1].from), rule.id + ' : phase ' + phase.id));
    for (const effects of layersOf(rule)) {
      for (const [island, zones] of Object.entries(effects.zones ?? {})) {
        assert.ok(rule.islands.includes(island), rule.id + ' : île ' + island);
        for (const [zone, table] of Object.entries(zones)) {
          assert.ok(zonesOf(island).includes(zone), rule.id + ' : zone ' + zone);
          for (const type of [...Object.keys(table.day ?? {}), ...Object.keys(table.night ?? {})]) assert.ok(PEOPLE.types[type], rule.id + ' : type ' + type);
        }
      }
      for (const [island, weather] of Object.entries(effects.weather ?? {})) assert.ok(rule.islands.includes(island) && living.weatherTypes[weather], rule.id + ' : temps ' + weather);
      for (const kind of effects.stopsTransports ?? []) assert.ok(living.transports[kind], rule.id + ' : transport ' + kind);
      for (const [island, kinds] of Object.entries(effects.closedRoadKinds ?? {})) for (const kind of kinds) assert.ok(rule.islands.includes(island) && roadKinds.has(kind), rule.id + ' : voie ' + kind);
      for (const [zone, depth] of Object.entries(effects.flood ?? {})) assert.ok(allZones.has(zone) && depth > 0, rule.id + ' : eau ' + zone);
      for (const [zone, factor] of Object.entries(effects.contamination ?? {})) assert.ok(allZones.has(zone) && factor >= 1, rule.id + ' : contamination ' + zone);
      if (effects.hazard) assert.ok(zonesOf(effects.hazard.island).includes(effects.hazard.zone) && effects.hazard.hitChance > 0 && effects.hazard.hitChance < 1);
    }
  }
  // The mutiny: armed mutineers are the prey; the unarmed inmates are there and are not.
  assert.ok(PEOPLE.types.mutin.armed && !PEOPLE.types.detenu.armed);
  assert.ok(layersOf(ruleOf('mutinerie')).some(effects => effects.zones?.calder && Object.values(effects.zones.calder).some(table => table.night?.mutin > 0)), 'des mutins à Calder');
  // The wheel of the Bible is 30 m high, at Gull Pier.
  const meeting = ruleOf('grande-roue').meeting;
  assert.deepEqual([meeting.zone, meeting.summitMeters, PEOPLE.types[meeting.chiefType].armed], ['6.4', 30, true]);
});

test('the standing state lasts with its season only; the strong times are drawn from the seed about as often as their chance', () => {
  const quiet = F.islesSeasonEventsActiveV1(EVENTS, 12, SEED);
  assert.ok(quiet.every(event => event.rule.season === null), 'hors saison, aucun événement de saison');
  const hurricane = F.islesSeasonEventsActiveV1(EVENTS, 12, SEED, {seasons: ['ouragan']}).find(event => event.rule.id === 'ouragan');
  assert.ok(hurricane.standing, 'pendant sa saison, l’état durable');
  assert.ok(!F.islesSeasonEventsActiveV1(EVENTS, 12, SEED, {seasons: ['ouragan']}).some(event => event.rule.id === 'mutinerie'));
  // A season opened early by a side mission is on along with the one of the date.
  assert.deepEqual(F.islesSeasonEventsActiveV1(EVENTS, 12, SEED, {seasons: ['ouragan', 'mutinerie']}).filter(event => event.standing).map(event => event.rule.id), ['ouragan', 'mutinerie']);
  const days = 600, all = {seasons: seasons.list.map(season => season.id)};
  for (const rule of EVENTS.list) {
    let drawn = 0;
    for (let day = 0; day < days; day++) if (F.islesSeasonSurgeDrawnV1(rule, day, SEED)) drawn++;
    assert.ok(Math.abs(drawn / days - rule.surge.chance) < 0.07, rule.id + ' : ' + drawn + ' jours sur ' + days);
  }
  const keys = seed => Array.from({length: 24 * 40}, (_, h) => F.islesSeasonEventsKeyV1(F.islesSeasonEventsActiveV1(EVENTS, h + 0.5, seed, all)));
  assert.deepEqual(keys(SEED), keys(SEED)); assert.notDeepEqual(keys(SEED), keys(SEED + 1));
  // Each strong time is within its hours and starts at its hour; the meeting of the wheel (23 h – 3 h) runs past midnight.
  let pastMidnight = false, outOfSeason = false;
  for (let h = 0; h < 24 * 80; h += 0.5) {
    for (const event of F.islesSeasonEventsActiveV1(EVENTS, h, SEED, all)) if (event.surge) {
      assert.ok(h >= event.surge.from && h < event.surge.to && event.surge.progress >= 0 && event.surge.progress < 1 && event.surge.progress >= event.surge.phase.from);
      assert.equal(event.surge.from % 24, event.rule.surge.startHour);
      if (event.rule.id === 'grande-roue' && h % 24 < 3) pastMidnight = true;
    }
    if (F.islesSeasonEventsActiveV1(EVENTS, h, SEED).some(event => event.rule.season !== null)) outOfSeason = true;
  }
  assert.ok(pastMidnight, 'une réunion se poursuit après minuit');
  assert.equal(outOfSeason, false, 'aucun temps fort de saison hors saison');
  // Forced: its usual length from the hour it was forced at, in or out of its season; an unknown one is ignored.
  const at = h => F.islesSeasonEventsActiveV1(EVENTS, h, SEED, {forcedAt: {mutinerie: FORCED, 'nulle-part': FORCED}}).filter(event => event.surge?.forced).map(event => event.rule.id);
  assert.deepEqual([at(FORCED - 0.1), at(FORCED), at(FORCED + 6.99), at(FORCED + 7)], [[], ['mutinerie'], ['mutinerie'], []]);
});

test('the hurricane: Saltmarsh under water and its roads cut all season, ferries stopped; the wall, the eye and the tail of its passage', () => {
  const season = {seasons: ['ouragan']}, standing = F.islesSeasonEventsActiveV1(EVENTS, 12 + 24 * 1000, SEED, season).filter(event => !event.surge || event.rule.id === 'ouragan');
  const calm = [{rule: ruleOf('ouragan'), standing: true, surge: null}];
  assert.ok(standing.length > 0);
  assert.equal(F.islesSeasonEventFloodV1(calm, '12.2'), 0.8); assert.equal(F.islesSeasonEventFloodV1(calm, '4.1'), 0); assert.equal(F.islesSeasonEventFloodV1([], '12.2'), 0);
  assert.ok(F.islesSeasonEventRoadClosedV1(calm, 'saltmarsh', 'bridge') && !F.islesSeasonEventRoadClosedV1(calm, 'calder', 'bridge') && !F.islesSeasonEventRoadClosedV1(calm, 'saltmarsh', 'road'));
  assert.ok(F.islesSeasonEventStopsTransportV1(calm, 'ferry') && !F.islesSeasonEventStopsTransportV1(calm, 'helicoptere') && !F.islesSeasonEventStopsTransportV1([], 'ferry'));
  assert.equal(F.islesEventWeatherV1(F.islesSeasonEventFacetsV1(calm), 'saltmarsh'), null, 'hors passage, le temps de l’île');
  const phase = at => forced('ouragan', at, season);
  assert.deepEqual([0.1, 0.3, 0.55, 0.9].map(at => phase(at)[0].surge.phase.id), ['approche', 'mur', 'oeil', 'queue']);
  const wall = phase(0.3), eye = phase(0.55);
  assert.equal(F.islesEventWeatherV1(F.islesSeasonEventFacetsV1(wall), 'saltmarsh'), 'tempete');
  assert.equal(F.islesEventWeatherV1(F.islesSeasonEventFacetsV1(eye), 'saltmarsh'), 'clair', 'l’œil : le ciel se dégage');
  assert.equal(F.islesEventWeatherV1(F.islesSeasonEventFacetsV1(wall), 'frost-isle'), null);
  assert.ok(F.islesSeasonEventFloodV1(wall, '12.2') > F.islesSeasonEventFloodV1(calm, '12.2') && F.islesSeasonEventFloodV1(wall, '12.3') > 0, 'l’eau monte');
  assert.ok(F.islesSeasonEventStopsTransportV1(wall, 'helicoptere') && F.islesSeasonEventRoadClosedV1(wall, 'saltmarsh', 'ford'), 'le passage garde les voies coupées');
  // Debris fly in the wall, not in the eye; the same seconds give the same hits, as for the lava bombs.
  const hazard = ruleOf('ouragan').surge.phases[1].effects.hazard, centre = {x: 3000, z: 4000}, zoneAt = id => id === hazard.zone ? centre : null;
  const over = (active, seconds, dx = 50) => F.islesEventHazardDamageV1(F.islesSeasonEventFacetsV1(active), zoneAt, {x: centre.x + dx, z: centre.z}, 0, seconds, SEED);
  const total = over(wall, 8000), shots = 8000 / hazard.everySeconds;
  assert.ok(total > 0 && total % hazard.damage === 0 && Math.abs(total / hazard.damage / shots - hazard.hitChance) < 0.06);
  assert.equal(over(wall, 8000), total); assert.equal(over(eye, 8000), 0); assert.equal(over(calm, 8000), 0); assert.equal(over(wall, 8000, hazard.radiusMeters + 1), 0);
  // Bayou Cross is emptied by the wall, and looters come out in the eye.
  const people = active => F.islesPeopleRulesWithEventsV1(PEOPLE, F.islesSeasonEventFacetsV1(active)).islands.saltmarsh.zones['12.2'];
  assert.deepEqual([people(wall).perCell, people(wall).night], [0, {}]);
  assert.ok(people(eye).night.contrebandier > 0);
  assert.ok(people(calm).day.pompier > 0, 'hors passage : les secours dans le village');
  assert.equal(F.islesPeopleRulesWithEventsV1(PEOPLE, F.islesSeasonEventFacetsV1([])), PEOPLE);
  // Forced out of its season, only the passage: no standing flood under it.
  assert.equal(forced('ouragan', 0.1)[0].standing, false);
  assert.equal(F.islesSeasonEventFloodV1(forced('ouragan', 0.1), '12.2'), 0);
});

test('the mutiny: Blackrock held all season, mutineers on the quays of Calder; the uprising, the crossing, the streets, the retaking', () => {
  const season = {seasons: ['mutinerie']}, calm = [{rule: ruleOf('mutinerie'), standing: true, surge: null}];
  const rulesOf = active => F.islesPeopleRulesWithEventsV1(PEOPLE, F.islesSeasonEventFacetsV1(active));
  const before = JSON.stringify(PEOPLE), held = rulesOf(calm);
  assert.equal(JSON.stringify(PEOPLE), before, 'les règles données ne changent pas');
  assert.ok(held.islands.blackrock.zones['B.1'].replace && held.islands.blackrock.zones['B.1'].night.mutin >= 5);
  const harbor = held.islands.calder.zones['4.2'];
  assert.ok(harbor.night.mutin > 0);
  assert.equal(harbor.night['gangster-docks'], PEOPLE.islands.calder.zones['4.2'].night['gangster-docks'], 'les mutins s’ajoutent aux gens du quartier');
  assert.equal(held.islands.ember, PEOPLE.islands.ember);
  assert.deepEqual([0.1, 0.3, 0.5, 0.9].map(at => forced('mutinerie', at, season)[0].surge.phase.id), ['soulevement', 'traversee', 'rues', 'reprise']);
  const mutins = at => rulesOf(forced('mutinerie', at, season)).islands.calder.zones;
  assert.ok(mutins(0.5)['4.2'].night.mutin > mutins(0.3)['4.2'].night.mutin && mutins(0.3)['4.2'].night.mutin > harbor.night.mutin, 'de plus en plus de mutins à Old Harbor');
  assert.ok(mutins(0.5)['4.8'].night.mutin > 0 && mutins(0.9)['4.2'].night.swat > 0 && mutins(0.9)['4.2'].night.mutin < mutins(0.5)['4.2'].night.mutin, 'puis la reprise');
  assert.ok(F.islesSeasonEventStopsTransportV1(forced('mutinerie', 0.5, season), 'metro') && !F.islesSeasonEventStopsTransportV1(calm, 'ferry'));
  // The key of the events changes at each phase, with the base module's key too.
  const keys = [0.1, 0.3, 0.5, 0.9].map(at => F.islesSeasonEventsKeyV1(forced('mutinerie', at, season)));
  assert.equal(new Set(keys).size, 4);
  assert.equal(new Set([0.1, 0.3, 0.5, 0.9].map(at => F.islesEventsKeyV1(F.islesSeasonEventFacetsV1(forced('mutinerie', at, season))))).size, 4);
  assert.equal(F.islesSeasonEventsKeyV1(forced('mutinerie', 0.5, season)), F.islesSeasonEventsKeyV1(forced('mutinerie', 0.55, season)));
});

test('« Les cendres »: the fire raises the contamination of Grayhaven, more in the fire front; ash on the island; the log', () => {
  const season = {seasons: ['cendres']}, calm = [{rule: ruleOf('cendres'), standing: true, surge: null}];
  assert.equal(F.islesSeasonEventContaminationV1([], '1N.3'), 1);
  assert.equal(F.islesSeasonEventContaminationV1(calm, '1N.3'), 1.5); assert.equal(F.islesSeasonEventContaminationV1(calm, '1N.1'), 1);
  const front = forced('cendres', 0.5, season);
  assert.equal(front[0].surge.phase.id, 'front');
  assert.ok(F.islesSeasonEventContaminationV1(front, '1N.5') > F.islesSeasonEventContaminationV1(calm, '1N.5'));
  assert.equal(F.islesEventWeatherV1(F.islesSeasonEventFacetsV1(front), 'grayhaven'), 'cendres');
  // Two events together: the deepest water and the strongest contamination win, the stops add up.
  const both = F.islesSeasonEventEffectsV1([...front, ...forced('ouragan', 0.3)]);
  assert.ok(both.stopsTransports.includes('avion') && both.stopsTransports.includes('barge') && both.flood['12.4'] > 0 && both.contamination['1N.5'] === 2);
  // The log: the season starts, a strong time starts, its phases, its end, the end of the season.
  const rule = ruleOf('cendres'), log = (a, b) => F.islesSeasonEventLogV1(a, b);
  assert.deepEqual(log([], calm), [rule.start]);
  assert.deepEqual(log(calm, forced('cendres', 0.1, season)), [rule.surge.start]);
  assert.deepEqual(log(forced('cendres', 0.1, season), front), [rule.surge.phases[1].text]);
  assert.deepEqual(log(front, front), []);
  assert.deepEqual(log(front, calm), [rule.surge.end]);
  assert.deepEqual(log(front, []), [rule.surge.end, rule.end]);
});

test('« La grande roue »: reach the summit of the stopped wheel unseen; seen, the meeting breaks up; the fight at the summit', () => {
  const rule = ruleOf('grande-roue'), M = rule.meeting, T = F.ISLES_GRANDE_ROUE_TRANSITIONS_V1;
  const active = forced('grande-roue', 0.2), found = F.islesGrandeRoueMeetingV1(active);
  assert.deepEqual([found.from, found.to, found.rules.summitMeters], [FORCED, FORCED + rule.surge.hours, M.summitMeters]);
  assert.equal(F.islesGrandeRoueMeetingV1([]), null);
  // The guards of the meeting are on the pier during it.
  assert.ok(F.islesPeopleRulesWithEventsV1(PEOPLE, F.islesSeasonEventFacetsV1(active)).islands.eastbank.zones['6.4'].night['gangster-docks'] >= 6);
  const wheel = {x: 500, z: 800, ground: 4}, meeting = {from: found.from, to: found.to};
  const at = (dx, height, more = {}) => ({meeting, wheel, hunter: {x: wheel.x + dx, y: wheel.ground + height, z: wheel.z}, seen: false, chiefKilled: false, ...more});
  const play = (inputs, state = F.createIslesGrandeRoueV1()) => {
    const events = [], phases = [];
    for (const input of inputs) {
      const from = state.phase, night = state.meeting, step = F.stepIslesGrandeRoueV1(state, M, input);
      state = step.state; events.push(...step.events); phases.push(state.phase);
      // Within one meeting each step follows the table, one transition after the other.
      if (state.phase !== from && state.phase !== 'idle' && state.meeting === night) assert.ok(T[from].includes(state.phase) || T[from].some(mid => T[mid].includes(state.phase)), from + ' → ' + state.phase);
    }
    return {state, events, phases};
  };
  const far = at(M.perimeterMeters + 20, 0), foot = at(M.reachRadius + 10, 0), rim = at(M.reachRadius + 2, 15), top = at(1, M.summitMeters - 1);
  // The clean run: approach, climb, summit, then the chief taken up there.
  const clean = play([far, foot, rim, top, at(1, M.summitMeters - 1, {chiefKilled: true, seen: true})]);
  assert.deepEqual(clean.phases, ['idle', 'approach', 'climb', 'reached', 'won']);
  assert.deepEqual(clean.events.map(event => [event.kind, event.honor]), [['approach', 0], ['climb', 0], ['reached', M.reward], ['won', M.fightReward]]);
  assert.equal(clean.events.at(-1).achievement, 'fete-foraine');
  assert.equal(clean.events.reduce((sum, event) => sum + event.honor, 0), M.reward + M.fightReward);
  // Nothing pays twice.
  assert.deepEqual(play([top, top], clean.state).events, []);
  // Seen on the way: lost for the night, whatever comes after.
  const seen = play([foot, at(M.reachRadius + 2, 15, {seen: true}), top, at(1, M.summitMeters - 1, {chiefKilled: true})]);
  assert.deepEqual(seen.phases, ['approach', 'seen', 'seen', 'seen']);
  assert.equal(seen.events.reduce((sum, event) => sum + event.honor, 0), 0);
  // Under the summit, or beside it, is not the summit; coming back down and leaving is allowed.
  assert.deepEqual(play([foot, rim, at(1, M.summitMeters - M.summitTolerance - 1), at(M.reachRadius + 1, M.summitMeters), foot, far]).phases, ['approach', 'climb', 'climb', 'climb', 'approach', 'idle']);
  // The chief killed elsewhere than at the summit is not the fight of the success.
  assert.equal(play([foot, rim, top, at(40, 0, {chiefKilled: true})]).state.phase, 'reached');
  // The meeting ends: a hunt under way is over, and everything is forgotten for another night.
  const ended = play([foot, rim, {...rim, meeting: null}]);
  assert.deepEqual([ended.state, ended.events.at(-1).kind], [F.createIslesGrandeRoueV1(), 'over']);
  assert.deepEqual(F.stepIslesGrandeRoueV1(seen.state, M, {...far, meeting: null}).state, F.createIslesGrandeRoueV1());
  assert.deepEqual(F.stepIslesGrandeRoueV1(clean.state, M, {...far, meeting: null}).events, []);
  // Another night, another chance.
  assert.deepEqual(play([{...foot, meeting: {from: found.from + 24, to: found.to + 24}}], seen.state).phases, ['approach']);
  assert.deepEqual(F.stepIslesGrandeRoueV1(F.createIslesGrandeRoueV1(), M, {...top, meeting: null}), {state: F.createIslesGrandeRoueV1(), events: []});
});
