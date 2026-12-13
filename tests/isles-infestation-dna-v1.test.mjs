import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

// The forms born of a host (mode « Infestation », chantier 3): app/game/isles/islesInfestationDna*.ts and islesInfestationBestiaryV1.ts.
const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationDnaV1";
export * from "./app/game/isles/islesInfestationDnaShapeV1";
export * from "./app/game/isles/islesInfestationDnaMeshV1";
export * from "./app/game/isles/islesInfestationBestiaryV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const look = JSON.parse(await readFile('app/game/data/islesLivingLookV1.json', 'utf8'));
const rules = JSON.parse(await readFile('app/game/data/islesInfestationDnaV1.json', 'utf8'));
const CONTEXT = {rules, living, look};
const SPECIES = Object.keys(living.species), PEOPLE = Object.keys(living.people.types);
const YAUTJA = rules.yautja.id, MIN_HOST = rules.parasite.lengthMeters / rules.parasite.smallerFactor;
const FORMS = F.islesInfestationDnaFormsV1(CONTEXT);
const STANDARD = ['oeuf', 'parasite', 'larve', 'ouvrier', 'guerrier', 'reine', 'semeur', 'capsule'];
const form = id => { const found = F.islesInfestationDnaFormV1(id, CONTEXT); assert.ok(found, 'une forme existe pour ' + id); return found; };
const ids = list => list.map(item => item.id);
/** A context with one more species, written like the living world writes them. */
const withSpecies = (id, species) => ({rules, look, living: {...living, species: {...living.species, [id]: species}}});

test('les données couvrent 77 animaux et 63 types de gens', () => {
  assert.equal(SPECIES.length, 77);
  assert.equal(PEOPLE.length, 63);
  // The children of the living world (« enfant », added by the populated islands) are never hosts.
  for (const id of PEOPLE.filter(type => living.people.types[type].child)) assert.equal(F.islesInfestationDnaEligibilityV1(id, CONTEXT).eligible, false, id + ' : jamais un hôte');
});

test('chaque hôte éligible donne une forme valide', () => {
  for (const id of [...SPECIES, ...PEOPLE, YAUTJA]) {
    const eligibility = F.islesInfestationDnaEligibilityV1(id, CONTEXT), found = F.islesInfestationDnaFormV1(id, CONTEXT);
    assert.equal(!!found, eligibility.eligible, id + ' : forme si et seulement si éligible');
    if (!found) { assert.ok(eligibility.reason && eligibility.label, id + ' : le refus est expliqué'); continue; }
    assert.ok(found.name.length > 3 && found.epithet.length > 1, id + ' : nom');
    assert.ok(rules.plans[found.plan], id + ' : gabarit connu');
    assert.ok(found.length >= rules.size.minFormMeters && found.length < 12, id + ' : taille ' + found.length);
    assert.ok(found.health >= rules.combat.health.min && found.health <= rules.combat.boss.maxHealth, id + ' : santé');
    assert.ok(found.damage >= rules.combat.damage.min && found.damage <= rules.combat.boss.maxDamage, id + ' : dégâts');
    assert.ok(found.speed > 0 && Number.isFinite(found.speed), id + ' : vitesse');
    assert.ok(found.moves.length >= 1 && found.attacks.length >= 1 && found.senses.length >= 1, id + ' : déplacement, attaque et sens');
    for (const move of found.moves) assert.ok((move.speed ?? move.distance) > 0 && rules.moves[move.id], id + ' : ' + move.id);
    for (const attack of found.attacks) assert.ok(attack.damage >= 1 && attack.range > 0 && attack.cooldown > 0, id + ' : ' + attack.id);
    for (const sense of found.senses) assert.ok(sense.range > 0, id + ' : ' + sense.id);
    assert.ok(found.group.size[0] >= 1 && found.group.size[0] <= found.group.size[1], id + ' : groupe');
    assert.ok(rules.activity.kinds[found.activity.id] && rules.behaviors.kinds[found.behavior.id], id + ' : rythme et conduite');
    assert.ok(found.crown >= rules.vary.crown[0] && found.crown <= rules.vary.crown[1], id + ' : couronne');
    assert.match(found.palette.copper, /^#[0-9a-f]{6}$/);
  }
});

test('une forme par hôte éligible, toutes distinctes', () => {
  const eligible = [...SPECIES, ...PEOPLE].filter(id => F.islesInfestationDnaEligibilityV1(id, CONTEXT).eligible && F.islesInfestationDnaHostIdV1(id, CONTEXT) !== YAUTJA);
  assert.equal(FORMS.length, eligible.length + 1, 'une forme par hôte, plus celle du Yautja');
  assert.ok(FORMS.length >= 120, FORMS.length + ' formes');
  assert.equal(new Set(ids(FORMS)).size, FORMS.length, 'identifiants distincts');
  assert.equal(new Set(FORMS.map(item => item.name)).size, FORMS.length, 'noms distincts');
  assert.equal(new Set(FORMS.map(item => item.signature)).size, FORMS.length, 'signatures distinctes');
  // The bodies too: no two forms draw the same volumes.
  const bodies = FORMS.map(item => JSON.stringify(F.islesInfestationDnaPartsV1(item, rules).map(part => [part.shape, part.slot, part.size.map(v => v.toFixed(3)), part.at.map(v => v.toFixed(3))])) + JSON.stringify(item.palette));
  assert.equal(new Set(bodies).size, FORMS.length, 'corps distincts');
});

test('les exclusions tiennent : insectes, trop petits, enfants, inconnus', () => {
  // Parasite 0,5 m : seul un corps de moins de 0,25 m est écarté ; le rat (0,28 m) devient un hôte.
  for (const id of ['rat', 'ecureuil', 'crabe', 'pigeon', 'macareux']) assert.equal(F.islesInfestationDnaEligibilityV1(id, CONTEXT).eligible, true, id + ' n’est pas deux fois plus petit que le parasite');
  for (const id of ['chauve-souris']) {
    assert.deepEqual([F.islesInfestationDnaEligibilityV1(id, CONTEXT).reason, F.islesInfestationDnaFormV1(id, CONTEXT)], ['trop-petit', null], id);
    assert.ok(F.islesInfestationDnaHostV1(id, CONTEXT).length < MIN_HOST, id + ' est deux fois plus petit que le parasite');
  }
  for (const id of SPECIES) {
    const host = F.islesInfestationDnaHostV1(id, CONTEXT);
    assert.equal(F.islesInfestationDnaEligibilityV1(id, CONTEXT).eligible, host.length >= MIN_HOST, id + ' : seule la taille écarte un animal des données');
  }
  assert.equal(F.islesInfestationDnaEligibilityV1('lyceen', CONTEXT).reason, 'enfant');
  assert.equal(F.islesInfestationDnaFormV1('person:lyceen', CONTEXT), null);
  assert.equal(F.islesInfestationDnaEligibilityV1('licorne', CONTEXT).reason, 'inconnu');
  assert.equal(F.dnaFormOf('licorne'), null);
  // Future data: an insect by class or by name, a child by flag or by name, whatever their size.
  const bee = withSpecies('abeille-geante', {label: 'abeille géante', class: 'gros gibier', honor: 0, health: 200, damage: 5, speed: 6, temper: 'flee', group: [1, 1], active: 'jour'});
  assert.equal(F.islesInfestationDnaEligibilityV1('abeille-geante', bee).reason, 'insecte');
  const beetle = withSpecies('bousier', {label: 'bousier', class: 'insecte', honor: 0, health: 200, damage: 0, speed: 1, temper: 'flee', group: [1, 1], active: 'jour'});
  assert.equal(F.islesInfestationDnaEligibilityV1('bousier', beetle).reason, 'insecte');
  const kids = {rules, look, living: {...living, people: {types: {...living.people.types, ecolier: {label: 'écolier', armed: false, health: 60, speed: 3}, mousse: {label: 'mousse', child: true, armed: false, health: 60, speed: 3}}}}};
  assert.equal(F.islesInfestationDnaEligibilityV1('ecolier', kids).reason, 'enfant');
  assert.equal(F.islesInfestationDnaEligibilityV1('mousse', kids).reason, 'enfant');
  assert.equal(F.islesInfestationDnaFormV1('mousse', kids), null);
  assert.equal(F.islesInfestationDnaBirthV1('lyceen', [], 0, CONTEXT).form, null);
});

test('la forme garde le gabarit de son hôte', () => {
  const plans = {loup: 'canine', jaguar: 'feline', cerf: 'hoofed', 'ours-brun': 'heavy', crocodile: 'saurian', aigle: 'avian', python: 'serpent', requin: 'fish', phoque: 'pinniped',
    morse: 'pinniped', tortue: 'flat', lapin: 'small', zebre: 'hoofed', policier: 'biped', chien: 'canine', [YAUTJA]: 'yautja'};
  for (const [id, plan] of Object.entries(plans)) assert.equal(form(id).plan, plan, id);
  const features = {cerf: 'bois', buffle: 'cornes', gnou: 'cornes', rhinoceros: 'corne-nasale', sanglier: 'defenses', morse: 'defenses', lion: 'criniere', zebre: 'rayures', tortue: 'carapace',
    raie: 'dard', vipere: 'crochets', 'serpent-a-sonnette': 'sonnette', aigle: 'serres', requin: 'aileron', dauphin: 'nageoires', heron: 'bec-long', swat: 'plaques', bucheron: 'bras-lame'};
  for (const [id, feature] of Object.entries(features)) assert.ok(form(id).features.includes(feature), id + ' garde : ' + feature);
  assert.ok(form('elan').length > form('cerf').length && form('cerf').length > form('lapin').length, 'la taille suit celle de l’hôte');
});

test('héritage : déplacement, attaques, sens, rythme, groupe', () => {
  const moves = id => ids(form(id).moves), attacks = id => ids(form(id).attacks), senses = id => ids(form(id).senses);
  assert.ok(moves('loup').includes('course') && moves('requin').includes('nage') && moves('aigle').includes('vol') && moves('jaguar').includes('escalade') && moves('lapin').includes('saut'));
  assert.ok(!moves('requin').includes('course') && moves('requin').includes('reptation'), 'un corps du large se traîne à terre');
  assert.ok(moves('crocodile').includes('nage') && moves('tapir').includes('nage'));
  assert.ok(attacks('sanglier').includes('charge'), 'la charge du sanglier');
  assert.ok(attacks('requin').includes('morsure-broyeuse'), 'la morsure du requin');
  assert.ok(attacks('aigle').includes('pique') && attacks('harpie').includes('pique'), 'le piqué du rapace');
  assert.ok(!attacks('canard').includes('pique'));
  assert.ok(attacks('vipere').includes('morsure-venimeuse') && attacks('anaconda').includes('constriction') && attacks('policier').includes('salve-epines'));
  assert.ok(senses('loup').includes('odorat') && senses('loup').includes('vision-nuit') && senses('aigle').includes('vue-percante') && senses('python').includes('thermique') && senses('argos').includes('thermique'));
  assert.ok(!senses('antilope').includes('vision-nuit'));
  assert.deepEqual([form('loup').activity.id, form('antilope').activity.id, form('cerf').activity.id, form('requin').activity.id], ['nocturne', 'diurne', 'crepusculaire', 'permanent']);
  assert.deepEqual([F.islesInfestationDnaAwakeV1(form('loup'), 23), F.islesInfestationDnaAwakeV1(form('loup'), 3), F.islesInfestationDnaAwakeV1(form('loup'), 12)], [true, true, false]);
  assert.equal(F.islesInfestationDnaRhythmV1(form('loup'), 12, rules), rules.activity.restFactor);
  assert.equal(F.islesInfestationDnaRhythmV1(form('antilope'), 12, rules), 1);
  assert.deepEqual([form('loup').group.id, form('jaguar').group.id, form('barracuda').group.id, form('mouette').group.id, form('gnou').group.id], ['meute', 'solitaire', 'banc', 'nuee', 'harde']);
  assert.deepEqual(form('loup').group.size, living.species.loup.group);
  assert.equal(form('jaguar').group.size[1], 1);
});

test('les valeurs de combat viennent de celles de l’hôte, par la règle des données', () => {
  const c = rules.combat, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  for (const id of ['loup', 'rhinoceros', 'lapin', 'requin']) {
    const host = living.species[id], found = form(id);
    assert.equal(found.health, Math.round(clamp(c.health.base + host.health * c.health.hostFactor, c.health.min, c.health.max)), id);
    assert.equal(found.damage, Math.round(clamp(c.damage.base + host.damage * c.damage.hostFactor, c.damage.min, c.damage.max)), id);
  }
  assert.ok(form('rhinoceros').health > form('loup').health && form('loup').health > form('lapin').health);
  assert.ok(form('guepard').speed > form('loup').speed && form('swat').health > form('citadin').health);
  // The rule is data: another factor, another form.
  const harder = {living, look, rules: {...rules, combat: {...c, health: {...c.health, hostFactor: c.health.hostFactor * 2}}}};
  assert.ok(F.islesInfestationDnaFormV1('loup', harder).health > form('loup').health);
});

test('une espèce future reçoit sa forme sans table', () => {
  const bison = withSpecies('bison', {label: 'bisons', class: 'gros gibier', honor: 12, health: 230, damage: 20, speed: 7, temper: 'charge-when-hurt', group: [6, 12], active: 'jour'});
  const born = F.islesInfestationDnaFormV1('bison', bison);
  assert.deepEqual([born.plan, born.epithet, born.group.id], ['heavy', 'bison', 'harde']);
  assert.ok(born.features.includes('cornes') && ids(born.attacks).includes('charge') && born.length > 2);
  const condor = F.islesInfestationDnaFormV1('condor', withSpecies('condor', {label: 'condor', class: 'oiseau', honor: 0, health: 30, damage: 4, speed: 12, temper: 'flee', group: [1, 2], active: 'jour'}));
  assert.ok(condor.plan === 'avian' && ids(condor.moves).includes('vol') && ids(condor.attacks).includes('pique'));
  const eel = F.islesInfestationDnaFormV1('murene', withSpecies('murene', {label: 'murène', class: 'prédateur', habitat: 'sea', honor: 6, health: 60, damage: 12, speed: 5, temper: 'ambush', group: [1, 1], active: 'nuit'}));
  assert.deepEqual([eel.plan, eel.moves[0].id, eel.behavior.id], ['fish', 'nage', 'embuscade']);
  const over = {living, look, rules: {...rules, overrides: {loup: {name: 'Hurleur', attacks: ['charge']}, lapin: {exclude: 'trop-petit'}}}};
  assert.equal(F.islesInfestationDnaFormV1('loup', over).name, 'Hurleur');
  assert.ok(ids(F.islesInfestationDnaFormV1('loup', over).attacks).includes('charge'));
  assert.equal(F.islesInfestationDnaFormV1('lapin', over), null);
});

test('la forme née d’un Yautja : un boss, une seule à la fois', () => {
  const boss = form(YAUTJA);
  assert.ok(boss.boss && boss.maxAlive === 1 && boss.rarity === 'boss' && boss.group.id === 'unique');
  assert.equal(F.islesInfestationDnaFormV1('bad-blood', CONTEXT).id, boss.id, 'un Bad Blood donne la même forme');
  assert.equal(FORMS.filter(item => item.boss).length, 1);
  assert.ok(['lames-os', 'trait-acide'].every(id => ids(boss.attacks).includes(id)), 'les armes du chasseur');
  assert.ok(boss.attacks.find(a => a.id === 'trait-acide').range > 10 && boss.features.includes('mandibules'));
  assert.ok(FORMS.every(item => item.boss || (item.health < boss.health && item.honor < boss.honor)), 'la plus forte et la plus honorable');
  assert.equal(F.islesInfestationDnaBirthV1('bad-blood', [], 0, CONTEXT).form.id, boss.id);
  assert.deepEqual(F.islesInfestationDnaBirthV1('yautja', ['adn-loup', boss.id], 0, CONTEXT), {form: null, caste: rules.yautja.fallbackCaste, reason: 'boss-en-vie'});
  const rare = {living, look, rules: {...rules, yautja: {...rules.yautja, chance: 0.25}}};
  assert.equal(F.islesInfestationDnaBirthV1('yautja', [], 0.5, rare).reason, 'tirage');
  assert.ok(F.islesInfestationDnaBirthV1('yautja', [], 0.1, rare).form.boss);
  assert.equal(F.islesInfestationDnaBirthV1('loup', ['adn-loup', 'adn-loup'], 0.99, CONTEXT).form.id, 'adn-loup', 'les autres formes ne sont pas limitées');
});

test('pure et déterministe', () => {
  const again = {rules: structuredClone(rules), living: structuredClone(living), look: structuredClone(look)};
  assert.deepEqual(F.islesInfestationDnaFormsV1(again), FORMS);
  assert.equal(F.islesInfestationDnaFormV1('loup', CONTEXT), F.islesInfestationDnaFormV1('loup', CONTEXT), 'mémorisée par contexte');
  assert.deepEqual(F.dnaFormOf('loup'), form('loup'), 'dnaFormOf lit les données du dépôt');
  assert.equal(F.islesInfestationDnaEpithetV1('chien-errant', 'meute de chiens errants'), 'chien errant');
  assert.equal(F.islesInfestationDnaEpithetV1('cheval-sauvage', 'chevaux sauvages'), 'cheval sauvage');
  assert.equal(F.islesInfestationDnaEpithetV1('chauve-souris', 'chauves-souris'), 'chauve-souris');
  assert.equal(F.islesInfestationDnaEpithetV1('mutant', 'bête de la quarantaine'), 'bête de la quarantaine');
});

test('les corps tiennent dans le budget de triangles', () => {
  const MAX = rules.mesh.maxTriangles, MIN = 60;
  for (const item of FORMS) {
    const parts = F.islesInfestationDnaPartsV1(item, rules), triangles = F.islesInfestationPartsTrianglesV1(parts);
    assert.ok(triangles >= MIN && triangles <= MAX, item.id + ' : ' + triangles + ' triangles');
    for (const part of parts) assert.ok([...part.size, ...part.at, ...(part.rot ?? [])].every(Number.isFinite) && part.size.every(v => v > 0), item.id + ' : volume fini');
    const bounds = F.islesInfestationPartsBoundsV1(parts);
    assert.ok(bounds.max[1] > 0 && bounds.max[1] - bounds.min[1] < item.length * 3 + 1 && bounds.max[2] - bounds.min[2] < item.length * 3 + 1, item.id + ' : gabarit');
    assert.ok(parts.some(part => part.slot === 'amber') && parts.some(part => part.slot === 'copper') && parts.some(part => part.slot === 'chitin'), item.id + ' : chitine, cuivre, bulbe d’ambre');
  }
  for (const kind of STANDARD) {
    const parts = F.islesInfestationStandardPartsV1(kind, rules), triangles = F.islesInfestationPartsTrianglesV1(parts);
    assert.ok(triangles >= 40 && triangles <= MAX, kind + ' : ' + triangles + ' triangles');
  }
  const queen = F.islesInfestationPartsBoundsV1(F.islesInfestationStandardPartsV1('reine', rules)), egg = F.islesInfestationPartsBoundsV1(F.islesInfestationStandardPartsV1('oeuf', rules));
  assert.ok(queen.max[1] > egg.max[1] * 2, 'la reine domine l’œuf');
  const many = F.islesInfestationDnaPartsV1(form('anaconda'), rules);
  const tight = F.fitIslesInfestationPartsV1(many, 150);
  assert.ok(F.islesInfestationPartsTrianglesV1(tight) <= 150 && tight.length < many.length && tight.length > 0, 'le budget retire les détails');
  assert.ok(F.islesInfestationDnaPartsV1(form('aigle'), rules).some(part => part.tag === 'wingL'), 'un oiseau garde ses ailes');
  assert.ok(F.islesInfestationDnaPartsV1(form('loup'), rules).filter(part => part.tag.startsWith('leg')).length >= 8, 'quatre pattes');
});

test('le maillage three.js compte les triangles annoncés', () => {
  const kit = F.createIslesInfestationMeshKitV1(rules);
  for (const item of [form('loup'), form('aigle'), form('python'), form('requin'), form('morse'), form('tortue'), form('policier'), form(YAUTJA)]) {
    const expected = F.islesInfestationPartsTrianglesV1(F.islesInfestationDnaPartsV1(item, rules)), body = kit.dna(item);
    assert.equal(F.islesInfestationMeshTrianglesV1(body), expected, item.id);
    assert.equal(body.userData.infestation.triangles, expected);
    assert.equal(body.children.length, 1, 'un seul maillage par corps');
    assert.ok(expected <= rules.mesh.maxTriangles);
    const position = body.children[0].geometry.getAttribute('position');
    for (let i = 0; i < position.count * 3; i++) assert.ok(Number.isFinite(position.array[i]));
    assert.equal(kit.dna(item).children[0].geometry, body.children[0].geometry, 'géométrie partagée par forme');
    const rig = kit.dna(item, true);
    assert.equal(F.islesInfestationMeshTrianglesV1(rig), expected);
    assert.ok(rig.userData.infestation.limbs.head && rig.children.length > 1, item.id + ' : membres articulés');
  }
  for (const kind of STANDARD) assert.equal(F.islesInfestationMeshTrianglesV1(kit.standard(kind)), F.islesInfestationPartsTrianglesV1(F.islesInfestationStandardPartsV1(kind, rules)), kind);
  const skull = F.islesInfestationSkullOfV1(form('cerf'), rules);
  assert.ok(F.islesInfestationMeshTrianglesV1(kit.skull(skull.id, skull)) > 20);
  assert.ok(kit.size > 0);
  kit.dispose();
  assert.equal(kit.size, 0);
  assert.equal(kit.dna(form('loup')).children.length, 0, 'un kit fermé ne construit plus');
});

test('bestiaire : une fiche par forme, débloquée à la rencontre', () => {
  const none = F.islesInfestationBestiaryV1([], CONTEXT);
  assert.equal(none.total, FORMS.length + STANDARD.length);
  assert.equal(none.unlocked, 0);
  assert.ok(none.cards.every(card => card.name === rules.bestiary.lockedName && card.traits.length === 0));
  const some = F.islesInfestationBestiaryV1(['adn-loup', 'std-oeuf'], CONTEXT);
  assert.equal(some.unlocked, 2);
  const card = some.cards.find(item => item.formId === 'adn-loup');
  assert.equal(card.name, form('loup').name);
  assert.match(card.text, /loup/);
  assert.deepEqual(card.traits.map(trait => trait.id), ['moves', 'attacks', 'senses', 'activity', 'group', 'behavior']);
  assert.match(card.traits.find(trait => trait.id === 'senses').value, /odorat/);
  assert.match(card.traits.find(trait => trait.id === 'group').value, /meute \(3 à 6\)/);
  assert.equal(some.cards.find(item => item.formId === 'std-oeuf').name, rules.standard.oeuf.label);
  assert.equal(F.islesInfestationStandardCardV1('licorne'), null);
  for (const item of FORMS) {
    const full = F.islesInfestationBestiaryCardV1(item, true, rules);
    assert.ok(full.text.length > 20 && full.text.length < 420 && full.traits.every(trait => trait.label && trait.value), item.id);
    assert.ok(!/undefined|NaN|\{/.test(full.name + full.text + full.traits.map(trait => trait.value).join()), item.id);
  }
  const catalog = F.islesInfestationBestiaryCatalogV1(CONTEXT);
  assert.equal(catalog.length, FORMS.length);
  assert.ok(catalog.every(entry => entry.formId && entry.label && entry.host && entry.movement && entry.attacks && entry.senses && entry.group && entry.weakness));
});

test('trophée : un crâne par forme', () => {
  const skulls = FORMS.map(item => F.islesInfestationSkullOfV1(item, rules));
  assert.equal(new Set(ids(skulls)).size, FORMS.length);
  assert.equal(new Set(skulls.map(skull => skull.label)).size, FORMS.length);
  for (const skull of skulls) assert.ok(skull.lengthMeters > 0 && skull.crown >= 3 && rules.skull.ranks.some(rank => rank.id === skull.rank.id) && skull.honor > 0, skull.id);
  const stag = F.islesInfestationSkullOfV1(form('cerf'), rules), boss = F.islesInfestationSkullOfV1(form(YAUTJA), rules);
  assert.ok(stag.features.includes('bois') && stag.label.includes(form('cerf').name));
  assert.deepEqual([boss.rank.id, boss.shape], ['legendaire', 'mandibules']);
  assert.ok(boss.features.includes('mandibules'));
});
