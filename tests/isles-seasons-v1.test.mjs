import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesSeasonsV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const RULES = JSON.parse(await readFile('app/game/data/islesSeasonsV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const seasonEvents = JSON.parse(await readFile('app/game/data/islesSeasonEventsV1.json', 'utf8'));
const reverseMaps = JSON.parse(await readFile('app/game/data/islesReverseHuntMapsV1.json', 'utf8'));

const EPOCH = Date.parse(RULES.calendar.epoch), DAY = 86400000, SEASON = RULES.calendar.weeks * 7 * DAY;
const CONTRACTS_PER_SEASON = 10, ALTAR_REWARD = [50, 200], BIBLE_SEASONS = ['ouragan', 'eruption', 'marche-noir', 'ete-polaire', 'mutinerie', 'invasion'];
const BRANCHES = [[], ['mara-spared'], ['mara-killed']];
const seasonOf = id => RULES.list.find(season => season.id === id);
const zonesOf = islandId => [...source.islands, ...source.islets].find(island => island.id === islandId)?.zones.map(zone => zone.id) ?? [];
const kill = (target, more = {}) => ({target, island: 'saltmarsh', blade: false, night: false, dawnDusk: false, seen: true, ...more});

test('the data: the six seasons of the Bible in its order, then « Les cendres »; each with its event, two named preys and ten contracts', () => {
  assert.deepEqual(RULES.list.map(season => season.id), [...BIBLE_SEASONS, 'cendres']);
  assert.equal(RULES.calendar.weeks, 8, 'décision de la Bible : saisons de 8 semaines');
  assert.equal(new Set(RULES.list.flatMap(season => season.contracts.map(contract => contract.id))).size, RULES.list.flatMap(season => season.contracts).length, 'ids de contrats uniques');
  assert.equal(new Set(RULES.list.flatMap(season => season.rewards.map(reward => reward.id))).size, RULES.list.length * 4, 'ids de récompenses uniques');
  const known = new Set([...seasonEvents.list.map(rule => rule.id), ...living.events.list.map(rule => rule.id), ...RULES.pendingWorldEvents]);
  for (const season of RULES.list) {
    assert.ok(season.title && season.place && season.map && season.radio.startsWith('«'), season.id);
    assert.ok(known.has(season.worldEvent), season.id + ' : événement ' + season.worldEvent);
    for (const island of season.islands) assert.ok(living.people.islands[island], season.id + ' : île ' + island);
    assert.ok(season.reverseVariant.title && season.reverseVariant.rule);
    if (season.reverseVariant.map) assert.ok(reverseMaps.maps[season.reverseVariant.map], season.id + ' : carte inversée');
    const named = new Set(season.legendaries.map(legendary => legendary.id));
    for (const legendary of season.legendaries) {
      assert.equal(legendary.honor, RULES.honor.legendary);
      assert.ok(zonesOf(legendary.island).includes(legendary.zone), legendary.id + ' : zone ' + legendary.zone);
      if (legendary.species) assert.ok(living.species[legendary.species], legendary.id);
      else assert.ok(living.people.types[legendary.type]?.armed || RULES.externalTargets.includes(legendary.type), legendary.id + ' : type ' + legendary.type);
    }
    for (const flags of BRANCHES) {
      const contracts = F.islesSeasonContractsV1(season, flags), legendaries = F.islesSeasonLegendariesV1(season, flags);
      assert.equal(contracts.length, CONTRACTS_PER_SEASON, season.id + ' [' + flags + '] : dix contrats');
      assert.ok(legendaries.length >= 1 && legendaries.length <= 2, season.id + ' [' + flags + '] : légendaires');
      for (const contract of contracts) if (named.has(contract.target)) assert.ok(legendaries.some(l => l.id === contract.target), contract.id + ' vise un légendaire de cette branche');
    }
    for (const contract of season.contracts) {
      assert.ok(contract.reward >= ALTAR_REWARD[0] && contract.reward <= ALTAR_REWARD[1] && contract.text, contract.id);
      assert.ok(['any', 'blade', 'night', 'dawnDusk', 'unseen'].includes(contract.condition), contract.id);
      if (contract.island) assert.ok(season.islands.includes(contract.island), contract.id + ' : île de la saison');
      // A prey is an animal, an armed human, a named prey of the season, or a type another work brings. Never an unarmed human.
      const type = living.people.types[contract.target];
      assert.ok(living.species[contract.target] || type?.armed || named.has(contract.target) || RULES.externalTargets.includes(contract.target), contract.id + ' : cible ' + contract.target);
    }
    assert.deepEqual(season.rewards.map(reward => reward.category).sort(), ['gravure', 'ornement', 'teinte', 'tenue-humaine'], season.id + ' : cosmétiques de la Bible');
    assert.ok(season.rewards.some(reward => reward.kind === 'contracts' && reward.goal === CONTRACTS_PER_SEASON), 'une récompense pour tous les contrats');
  }
  // The two branches of « Les cendres »: spared, Mara is an ally and her scavengers are no prey.
  const ash = seasonOf('cendres');
  assert.deepEqual(F.islesSeasonAlliesV1(ash, ['mara-spared']).map(ally => ally.id), ['mara-la-grise']);
  assert.deepEqual(F.islesSeasonAlliesV1(ash, []), []);
  assert.ok(F.islesSeasonContractsV1(ash, ['mara-spared']).every(contract => contract.target !== 'charognard'));
  assert.deepEqual(F.islesSeasonLegendariesV1(ash, []).map(l => l.id), ['mara-la-grise', 'chef-equipe-wy']);
  assert.deepEqual(F.islesSeasonLegendariesV1(ash, ['mara-killed']).map(l => l.id), ['lieutenant-de-mara', 'chef-equipe-wy']);
  assert.deepEqual(F.islesSeasonLegendariesV1(ash, ['mara-spared']).map(l => l.id), ['chef-equipe-wy']);
});

test('the calendar: the real date gives the season, its week and its day; boundaries, cycle and dates before the epoch', () => {
  const first = F.islesSeasonAtV1(RULES, EPOCH);
  assert.deepEqual([first.season.id, first.key, first.cycle, first.index, first.week, first.day, first.daysLeft, first.progress], ['ouragan', 'c0-ouragan', 0, 0, 1, 1, 55, 0]);
  assert.equal(first.endsAt - first.startsAt, SEASON); assert.equal(F.islesSeasonLengthV1(RULES), SEASON);
  // 13 December 2026 is the 21st day of the first season: week 3.
  const today = F.islesSeasonAtV1(RULES, Date.parse('2026-12-13T10:00:00Z'));
  assert.deepEqual([today.season.id, today.day, today.week], ['ouragan', 21, 3]);
  // The last millisecond of a season, then the first of the next.
  const last = F.islesSeasonAtV1(RULES, EPOCH + SEASON - 1), next = F.islesSeasonAtV1(RULES, EPOCH + SEASON);
  assert.deepEqual([last.season.id, last.week, last.day, last.daysLeft], ['ouragan', 8, 56, 0]);
  assert.deepEqual([next.season.id, next.key, next.day, next.startsAt], ['eruption', 'c0-eruption', 1, last.endsAt]);
  // After the seven seasons the cycle starts again, under another key.
  const again = F.islesSeasonAtV1(RULES, EPOCH + RULES.list.length * SEASON + DAY);
  assert.deepEqual([again.season.id, again.key, again.cycle, again.day], ['ouragan', 'c1-ouragan', 1, 2]);
  const before = F.islesSeasonAtV1(RULES, EPOCH - 1);
  assert.deepEqual([before.season.id, before.key, before.day], ['cendres', 'c-1-cendres', 56]);
  // The same date always gives the same season; every day of two cycles is in a season that contains it.
  for (let day = -400; day < 800; day += 3) {
    const at = EPOCH + day * DAY + 12345, now = F.islesSeasonAtV1(RULES, at);
    assert.ok(at >= now.startsAt && at < now.endsAt && now.day >= 1 && now.day <= 56 && now.week >= 1 && now.week <= 8 && now.progress >= 0 && now.progress < 1);
    assert.deepEqual(F.islesSeasonAtV1(RULES, at), now);
  }
  const calendar = F.islesSeasonCalendarV1(RULES, EPOCH + 5 * DAY, 8);
  assert.deepEqual(calendar.map(item => item.key), ['c0-ouragan', 'c0-eruption', 'c0-marche-noir', 'c0-ete-polaire', 'c0-mutinerie', 'c0-invasion', 'c0-cendres', 'c1-ouragan']);
  assert.equal(calendar[0].day, 6); assert.equal(calendar[1].day, 1);
  for (let i = 1; i < calendar.length; i++) assert.equal(calendar[i].startsAt, calendar[i - 1].endsAt);
  assert.equal(F.islesSeasonDateLabelV1(EPOCH), '23 novembre 2026');
  assert.equal(F.islesSeasonDateLabelV1(Date.parse('2027-03-01T00:00:00Z')), '1er mars 2027');
});

test('contracts: a kill counts for each open contract it fits; count, island and condition; a done contract pays once', () => {
  const season = seasonOf('ouragan'), start = F.createIslesSeasonProgressV1('c0-ouragan');
  const frozen = JSON.stringify(start);
  // A smuggler at night on Saltmarsh: one of three for the count, and the night contract at once.
  let step = F.islesSeasonKillV1(start, RULES, season, kill('contrebandier', {night: true}));
  assert.equal(JSON.stringify(start), frozen, 'le progrès donné ne change pas');
  assert.deepEqual(step.completed.map(c => c.id), ['ouragan-contrebandier-nuit']);
  assert.equal(step.honor, 100); assert.equal(step.progress.honor, 100); assert.equal(step.progress.kills['ouragan-contrebandiers'], 1);
  step = F.islesSeasonKillV1(step.progress, RULES, season, kill('contrebandier', {night: true}));
  assert.deepEqual(step.completed, [], 'le contrat de nuit ne paie pas deux fois');
  step = F.islesSeasonKillV1(step.progress, RULES, season, kill('contrebandier'));
  assert.deepEqual(step.completed.map(c => c.id), ['ouragan-contrebandiers']);
  assert.equal(step.progress.honor, 250); assert.equal(step.progress.kills['ouragan-contrebandiers'], undefined);
  // Elsewhere, or without the condition, nothing; the progress itself comes back.
  const same = F.islesSeasonKillV1(step.progress, RULES, season, kill('alligator', {island: 'verdant', blade: true}));
  assert.equal(same.progress, step.progress);
  assert.equal(F.islesSeasonKillV1(step.progress, RULES, season, kill('alligator')).progress, step.progress, 'un alligator sans la lame');
  assert.equal(F.islesSeasonKillV1(step.progress, RULES, season, kill('panthere')).progress, step.progress, 'une panthère, vu');
  assert.deepEqual(F.islesSeasonKillV1(step.progress, RULES, season, kill('panthere', {seen: false})).completed.map(c => c.id), ['ouragan-panthere-invisible']);
  // A named prey counts for the contract that names it and for those of its species.
  const named = F.islesSeasonKillV1(start, RULES, season, kill('alligator', {legendary: 'mere-bayou-enragee', blade: true}));
  assert.deepEqual(named.completed.map(c => c.id).sort(), ['ouragan-alligator-lame', 'ouragan-mere-bayou']);
  // A contract of a branch the hunter is not on never counts.
  const ash = seasonOf('cendres'), scav = kill('charognard', {island: 'grayhaven', blade: true});
  assert.equal(F.islesSeasonKillV1(F.createIslesSeasonProgressV1('c0-cendres'), RULES, ash, scav, ['mara-spared']).completed.length, 0);
  assert.equal(F.islesSeasonKillV1(F.createIslesSeasonProgressV1('c0-cendres'), RULES, ash, scav, []).completed.length, 1);
});

test('rewards: earned by playing, kept after the season; the ten contracts make the success « Saison »', () => {
  const season = seasonOf('mutinerie');
  let progress = F.createIslesSeasonProgressV1('c0-mutinerie');
  assert.ok(F.islesSeasonRewardsV1(progress, season).every(item => !item.earned && !item.owned && item.have === 0));
  assert.deepEqual(F.islesSeasonClaimV1(progress, season).granted, []);
  assert.equal(F.islesSeasonCompleteV1(progress, season), false);
  const finish = contract => {
    const legendary = season.legendaries.find(l => l.id === contract.target);
    for (let i = 0; i < (contract.count ?? 1); i++) progress = F.islesSeasonKillV1(progress, RULES, season,
      {target: legendary ? legendary.type : contract.target, legendary: legendary?.id, island: contract.island ?? legendary?.island ?? 'calder', blade: true, night: true, dawnDusk: true, seen: false}).progress;
  };
  season.contracts.slice(0, 3).forEach(finish);
  const three = F.islesSeasonRewardsV1(progress, season).filter(item => item.earned).map(item => item.reward.id);
  assert.ok(three.includes('saison-mutinerie-teinte') && !three.includes('saison-mutinerie-gravure'), three.join());
  let claim = F.islesSeasonClaimV1(progress, season);
  assert.ok(claim.granted.some(reward => reward.id === 'saison-mutinerie-teinte'));
  assert.deepEqual(F.islesSeasonClaimV1(claim.progress, season).granted, [], 'une récompense n’est donnée qu’une fois');
  progress = claim.progress;
  season.contracts.forEach(finish);
  assert.equal(progress.done.length, 10); assert.ok(F.islesSeasonCompleteV1(progress, season));
  assert.equal(progress.honor, season.contracts.reduce((sum, contract) => sum + contract.reward, 0));
  for (let i = 0; i < 3; i++) progress = F.islesSeasonReverseWinV1(progress);
  progress = F.islesSeasonHonorV1(progress, RULES, 1000);
  claim = F.islesSeasonClaimV1(progress, season);
  assert.deepEqual(claim.progress.cosmetics.sort(), season.rewards.map(reward => reward.id).sort());
  // A fault takes honour away, never under the floor.
  assert.equal(F.islesSeasonHonorV1(F.createIslesSeasonProgressV1('k'), RULES, -100).honor, RULES.honor.floor);
  assert.equal(F.islesSeasonHonorV1(progress, RULES, -100).honor, progress.honor - 100);
  // The next season starts a fresh progress with the cosmetics kept; within the season the progress itself comes back.
  const at = EPOCH + 4 * SEASON + DAY, here = F.islesSeasonProgressAtV1(claim.progress, RULES, at);
  assert.equal(here.changed, false); assert.equal(here.progress, claim.progress);
  const later = F.islesSeasonProgressAtV1(claim.progress, RULES, at + SEASON);
  assert.deepEqual([later.changed, later.progress.key, later.progress.honor, later.progress.done.length, later.progress.opened], [true, 'c0-invasion', 0, 0, false]);
  assert.deepEqual(later.progress.cosmetics, claim.progress.cosmetics);
  assert.equal(F.islesSeasonOpenedV1(later.progress).opened, true);
  assert.equal(F.islesSeasonProgressAtV1(null, RULES, at).progress.key, 'c0-mutinerie');
});

test('the save: a progress goes through JSON and back; anything else gives null or is cleaned', () => {
  const progress = {...F.createIslesSeasonProgressV1('c0-ouragan', ['saison-ouragan-teinte']), honor: 320, kills: {'ouragan-contrebandiers': 2}, done: ['ouragan-requin'], reverseWins: 2, opened: true};
  assert.deepEqual(F.parseIslesSeasonProgressV1(JSON.parse(JSON.stringify(progress))), progress);
  for (const bad of [null, undefined, 3, 'x', [], {}, {key: ''}, {key: 4}]) assert.equal(F.parseIslesSeasonProgressV1(bad), null);
  assert.deepEqual(F.parseIslesSeasonProgressV1({key: 'k', honor: -5, kills: {a: 'x', b: 2.7, c: 0}, done: ['a', 'a', 3, ''], reverseWins: Infinity, opened: 'oui', cosmetics: null}),
    {key: 'k', honor: 0, kills: {b: 2}, done: ['a'], reverseWins: 0, opened: false, cosmetics: []});
});
