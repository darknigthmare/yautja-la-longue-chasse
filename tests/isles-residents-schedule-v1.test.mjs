import assert from 'node:assert/strict';
import test from 'node:test';
import {F, R, people, models, sites, SEED, rosterOf, allRosters, entries, clone, MONDAY, TUESDAY, SATURDAY, SUNDAY} from './isles-residents-v1.helper.mjs';

const PLACES = ['logement', 'travail', 'ecole', 'loisir', 'courses', 'sortie', 'culte'];
const FAMILIES = ['metier', 'famille', 'marginal', 'force', 'secours'];
const DAY_HOURS = 24, SAMPLE_MINUTES = 3, SHORTEST_LEG_MINUTES = 15, EPSILON = 1e-6;
const CITY = '4.1';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const at = (roster, resident, hour, day = TUESDAY, context) => F.islesResidentActivityV1(R, roster, resident, {hour, day}, context);
const schedules = entries(R.schedules), occupations = entries(R.occupations);
const listsOf = schedule => [schedule.travail, ...(Array.isArray(schedule.repos) ? [schedule.repos] : [])];
/** Every resident of the archipelago with its roster. */
const everybody = () => allRosters().flatMap(roster => roster.residents.map(resident => ({roster, resident})));

test('chaque horaire couvre la journée sans trou, part du logement et y revient', () => {
  assert.ok(schedules.length >= 15, 'au moins quinze horaires');
  for (const [id, schedule] of schedules) {
    assert.ok(['semaine', 'rotation', 'continu'].includes(schedule.rythme.type), id);
    if (typeof schedule.repos === 'string') assert.ok(Array.isArray(R.schedules[schedule.repos]?.repos), id + ' renvoie à un repos qui existe');
    for (const list of listsOf(schedule)) {
      assert.equal(list[0][0], 0, id + ' commence à 0 h');
      assert.equal(list[list.length - 1][1], DAY_HOURS, id + ' finit à 24 h');
      assert.equal(list[0][3], 'logement', id + ' commence au logement');
      assert.equal(list[list.length - 1][3], 'logement', id + ' finit au logement');
      list.forEach((block, index) => {
        const [from, to, activity, place] = block, where = id + ' bloc ' + index;
        assert.ok(to > from, where + ' a une durée');
        assert.ok(typeof R.activities[activity] === 'object', where + ' : activité ' + activity);
        assert.ok(PLACES.includes(place), where + ' : lieu ' + place);
        if (index > 0) {
          assert.equal(from, list[index - 1][1], where + ' suit le précédent');
          // On ne change de lieu qu'en faisant le trajet.
          if (activity !== 'trajet') assert.equal(place, list[index - 1][3], where + ' reste au lieu du bloc précédent');
        }
        if (activity === 'trajet') assert.equal(list[index + 1][3], place, where + ' mène au lieu du bloc suivant');
      });
    }
  }
});

test('chaque journée contient le sommeil, des repas et du temps libre', () => {
  for (const [id, schedule] of schedules) for (const list of listsOf(schedule)) {
    const hours = name => list.filter(block => block[2] === name).reduce((sum, block) => sum + block[1] - block[0], 0);
    assert.ok(hours('sommeil') >= 6, id + ' dort au moins six heures');
    assert.ok(hours('repas') >= 1, id + ' mange');
    assert.ok(list.some(block => ['loisir', 'sortie', 'errance', 'promenade'].includes(block[2])), id + ' a du temps libre');
  }
});

test('les métiers couvrent les cinq familles d’humains et restent compatibles avec la section people', () => {
  const stamps = Object.keys(people.stamps), sets = R.outfits.sets;
  for (const family of FAMILIES) assert.ok(occupations.some(([, job]) => job.famille === family), 'famille ' + family);
  for (const [id, job] of occupations) {
    assert.ok(people.types[job.type] || job.type === R.children.peopleType, id + ' : type ' + job.type);
    for (const schedule of typeof job.horaire === 'string' ? [job.horaire] : Object.keys(job.horaire)) assert.ok(typeof R.schedules[schedule] === 'object', id + ' : horaire ' + schedule);
    for (const stamp of job.lieux) assert.ok(stamps.includes(stamp), id + ' : lieu ' + stamp);
    assert.ok(sets[job.tenue], id + ' : tenue ' + job.tenue);
    if (job.modele) assert.ok(models.models[job.modele], id + ' : modèle ' + job.modele);
    assert.ok(job.ages[0] <= job.ages[1], id);
  }
  // Tout type sans arme de la section people est un métier, une allure de loisir, ou un type écarté nommément.
  const covered = new Set([...occupations.map(([, job]) => job.type), ...entries(R.hobbies).map(([, hobby]) => hobby.peopleType).filter(Boolean),
    ...R.excludedTypes.named, ...R.excludedTypes.leisure]);
  for (const type of Object.keys(people.types)) assert.ok(covered.has(type), 'type ' + type + ' couvert');
  for (const type of [...R.excludedTypes.named, ...R.excludedTypes.leisure]) assert.ok(people.types[type], 'type écarté ' + type + ' existe');
  for (const [, hobby] of entries(R.hobbies)) {
    if (hobby.peopleType) assert.ok(people.types[hobby.peopleType] && !people.types[hobby.peopleType].armed, hobby.peopleType);
    if (hobby.tenue) assert.ok(sets[R.outfits.defaults[hobby.tenue]], 'tenue de loisir ' + hobby.tenue);
  }
});

test('les logements, les lieux et les noms des données sont cohérents', () => {
  const stamps = Object.keys(people.stamps);
  for (const [stamp, housing] of entries(R.housing)) {
    assert.ok(stamps.includes(stamp), 'type de zone ' + stamp);
    assert.ok(housing.households > 0 && housing.radius > 0, stamp);
    for (const id of Object.keys(housing.compositions)) assert.ok(R.compositions[id], stamp + ' : composition ' + id);
    for (const id of Object.keys(housing.occupations)) assert.ok(typeof R.occupations[id] === 'object', stamp + ' : métier ' + id);
  }
  for (const id of PLACES.filter(place => place !== 'logement')) {
    assert.ok(typeof R.places[id] === 'object', 'lieu ' + id);
    for (const stamp of R.places[id].stamps ?? []) assert.ok(stamps.includes(stamp), id + ' : ' + stamp);
  }
  for (const id of [R.kinship.elderOccupation, R.kinship.childOccupation, R.kinship.teenOccupation]) assert.ok(typeof R.occupations[id] === 'object', id);
  assert.equal(new Set(R.names.given).size, R.names.given.length, 'prénoms sans doublon');
  assert.equal(new Set(R.names.family).size, R.names.family.length, 'noms sans doublon');
  for (const name of R.names.reserved) assert.ok(!R.names.family.includes(name), name + ' est réservé à un personnage nommé');
  // Ajouté par l’intégration (ISLES-VIE-B) : le type proposé, marqué enfant (jamais blessé ni ciblé).
  assert.deepEqual((({label, armed, health, speed}) => ({label, armed, health, speed}))(people.types[R.children.peopleType]), R.children.proposedType);
  assert.equal(people.types[R.children.peopleType].child, true);
  assert.equal(R.children.proposedType.armed, false);
});

test('les habitants d’une zone sont les mêmes à chaque appel et changent avec la graine', () => {
  const first = F.islesResidentsRosterV1(R, sites, CITY, SEED), again = F.islesResidentsRosterV1(R, sites, CITY, SEED);
  assert.deepEqual(first, again);
  assert.equal(first.households.length, R.housing.city.households);
  const other = F.islesResidentsRosterV1(R, sites, CITY, SEED + 1);
  assert.notDeepEqual(first.residents.map(item => item.name), other.residents.map(item => item.name));
  assert.deepEqual(clone(first), first, 'données simples, sauvegardables telles quelles');
  assert.deepEqual(F.islesResidentsRosterV1(R, sites, 'zone-inconnue', SEED).residents, []);
});

test('chaque zone habitable de l’archipel a ses habitants, une zone sans logement n’en a pas', () => {
  let housed = 0;
  for (const site of sites) {
    const roster = rosterOf(site.id), housing = R.housing[site.stamp];
    if (typeof housing !== 'object') { assert.equal(roster.residents.length, 0, site.id + ' (' + site.stamp + ')'); continue; }
    housed++;
    assert.ok(roster.residents.length >= roster.households.length && roster.households.length > 0, site.id);
    assert.equal(roster.islandId, site.islandId);
    for (const household of roster.households) {
      assert.ok(far(household.home, site) <= housing.radius + EPSILON, household.id + ' dans son quartier');
      assert.ok(household.members.length > 0, household.id);
    }
  }
  assert.ok(housed >= 40, 'au moins quarante zones habitées');
  const everyone = everybody();
  assert.ok(everyone.length >= 1000, 'au moins mille habitants dans l’archipel : ' + everyone.length);
  for (const family of FAMILIES) assert.ok(everyone.some(({resident}) => resident.family === family), 'famille ' + family);
  for (const group of Object.keys(R.ageGroups)) assert.ok(everyone.some(({resident}) => resident.ageGroup === group), 'âge ' + group);
});

test('chaque habitant a une identité stable et complète', () => {
  const islandOf = new Map(sites.map(site => [site.id, site.islandId])), ids = new Set();
  for (const {roster, resident} of everybody()) {
    assert.ok(!ids.has(resident.id), resident.id + ' unique'); ids.add(resident.id);
    assert.equal(roster.residents[resident.index], resident);
    assert.ok(roster.households[resident.householdIndex].members.includes(resident.index), resident.id);
    assert.ok(resident.givenName && resident.familyName && resident.name === resident.givenName + ' ' + resident.familyName, resident.id);
    assert.ok(!R.names.reserved.includes(resident.familyName), resident.name);
    const job = R.occupations[resident.occupation], group = R.ageGroups[resident.ageGroup];
    assert.ok(typeof job === 'object' && typeof R.schedules[resident.schedule] === 'object', resident.id);
    assert.ok(resident.age >= group.from && resident.age <= group.to, resident.id + ' : ' + resident.age + ' ans, ' + resident.ageGroup);
    assert.equal(resident.minor, resident.age < 18, resident.id);
    assert.equal(resident.peopleType, resident.ageGroup === 'enfant' ? R.children.peopleType : job.type);
    assert.ok(resident.temperament === 'enfant' ? resident.ageGroup === 'enfant' : R.reactions.temperaments[resident.temperament], resident.id + ' : ' + resident.temperament);
    for (const place of PLACES) {
      const spot = resident.places[place];
      assert.ok(spot && Number.isFinite(spot.x) && Number.isFinite(spot.z), resident.id + ' : ' + place);
      assert.equal(islandOf.get(spot.siteId), resident.islandId, resident.id + ' : ' + place + ' sur son île');
    }
    assert.equal(resident.places.logement.siteId, resident.zoneId);
  }
});

test('les liens familiaux sont réciproques et les âges plausibles', () => {
  let couples = 0, children = 0, elders = 0;
  for (const {roster, resident} of everybody()) {
    const get = id => F.islesResidentByIdV1(roster, id);
    if (resident.partnerId) {
      const partner = get(resident.partnerId); couples++;
      assert.equal(partner.partnerId, resident.id);
      assert.equal(partner.householdId, resident.householdId);
      assert.ok(!partner.minor && !resident.minor, resident.id);
    }
    for (const id of resident.parentIds) {
      const parent = get(id);
      assert.ok(parent.childIds.includes(resident.id) && parent.householdId === resident.householdId, resident.id);
      assert.ok(parent.age - resident.age >= 18, resident.id + ' : parent plus âgé d’au moins 18 ans');
    }
    for (const id of resident.childIds) assert.ok(get(id).parentIds.includes(resident.id), resident.id);
    if (resident.role === 'enfant') {
      children++;
      assert.ok(resident.minor && resident.parentIds.length >= 1, resident.id + ' vit avec un parent');
      assert.equal(resident.familyName, roster.households[resident.householdIndex].familyName);
    }
    if (resident.role === 'aieul') elders++;
    assert.equal(resident.housemateIds.length, roster.households[resident.householdIndex].members.length - 1);
    // Aucun mineur ne vit sans adulte.
    if (resident.minor) assert.ok(resident.housemateIds.some(id => !get(id).minor), resident.id);
  }
  assert.ok(couples > 100 && children > 100 && elders > 30, couples + ' ' + children + ' ' + elders);
});

test('un employé de bureau dort, travaille, mange et se repose aux heures prévues', () => {
  const roster = rosterOf(CITY), worker = roster.residents.find(item => item.schedule === 'bureau' && item.occupation === 'employe');
  const night = at(roster, worker, 3), morning = at(roster, worker, 10), noon = at(roster, worker, 12.75), evening = at(roster, worker, 21);
  assert.deepEqual([night.activity, night.place, night.interior, night.awake, night.tenue], ['sommeil', 'logement', true, false, 'nuit']);
  assert.deepEqual([morning.activity, morning.place, morning.workDay], ['travail', 'travail', true]);
  assert.equal(morning.siteId, worker.places.travail.siteId);
  assert.deepEqual([morning.x, morning.z], [worker.places.travail.x, worker.places.travail.z]);
  assert.equal(noon.activity, 'repas');
  assert.deepEqual([evening.place, evening.interior], ['logement', true]);
  const saturday = at(roster, worker, 10, SATURDAY);
  assert.equal(saturday.workDay, false);
  assert.notEqual(saturday.activity, 'travail');
  // Le numéro du jour de la semaine peut venir de l'horloge réelle du jeu.
  assert.equal(F.islesResidentActivityV1(R, roster, worker, {hour: 10, day: 0, weekday: SATURDAY}).workDay, false);
  assert.equal(F.islesResidentActivityV1(R, roster, worker, {hour: 10, day: 0, weekday: MONDAY}).activity, 'travail');
  assert.deepEqual(at(roster, worker, 10), at(roster, worker, 10), 'même heure, même réponse');
});

test('les travailleurs de nuit travaillent la nuit et dorment le jour', () => {
  const night = everybody().filter(({resident}) => resident.schedule === 'poste-nuit');
  assert.ok(night.length >= 20, 'des travailleurs de nuit : ' + night.length);
  let working = 0, sleeping = 0;
  for (const {roster, resident} of night) for (let day = 0; day < 6; day++) {
    const late = at(roster, resident, 2, day), midday = at(roster, resident, 10, day);
    if (late.activity === 'travail') working++;
    if (midday.activity === 'sommeil') sleeping++;
    assert.notEqual(midday.activity, 'travail', resident.id + ' ne travaille pas à 10 h');
  }
  assert.ok(working > night.length * 2 && sleeping > night.length * 3, working + ' ' + sleeping);
  const shadows = everybody().filter(({resident}) => resident.schedule === 'ombre');
  assert.ok(shadows.length > 0);
  for (const {roster, resident} of shadows) assert.equal(at(roster, resident, 23).activity, 'travail', resident.id + ' tient son territoire la nuit');
});

test('personne ne se téléporte : on ne change de lieu qu’en chemin', () => {
  for (const zone of [CITY, '2.5', '6.4']) {
    const roster = rosterOf(zone);
    for (const resident of roster.residents) {
      const household = roster.households[resident.householdIndex];
      const points = [...Object.values(resident.places), household.outing];
      const reach = Math.max(...points.flatMap(a => points.map(b => far(a, b)))) + 2 * R.places.ensembleSpread;
      let before = null;
      // Du vendredi au lundi : jours de travail, week-end, et les passages de minuit.
      for (let minute = 4 * 1440; minute < 8 * 1440; minute += SAMPLE_MINUTES) {
        const now = F.islesResidentActivityV1(R, roster, resident, {hour: minute / 60, day: 0});
        if (before) {
          const moved = far(before, now);
          if (before.activity !== 'trajet' && now.activity !== 'trajet') assert.ok(moved < EPSILON, resident.id + ' saute de ' + before.activity + ' à ' + now.activity + ' à ' + (minute / 60));
          else assert.ok(moved <= reach * SAMPLE_MINUTES / SHORTEST_LEG_MINUTES + EPSILON, resident.id + ' va trop vite à ' + (minute / 60));
        }
        before = now;
      }
    }
  }
});

test('les enfants vont à l’école, jouent dans la cour et sortent en famille le week-end', () => {
  const kids = everybody().filter(({resident}) => resident.ageGroup === 'enfant');
  assert.ok(kids.length >= 150, 'des enfants dans les îles : ' + kids.length);
  let outings = 0;
  for (const {roster, resident} of kids) {
    const lesson = at(roster, resident, 9.2), yard = at(roster, resident, 10.12 - roster.households[resident.householdIndex].jitterHours);
    assert.deepEqual([lesson.activity, lesson.place, lesson.interior, lesson.tenue], ['ecole', 'ecole', true, 'ecole'], resident.id);
    assert.deepEqual([yard.activity, yard.interior], ['recreation', false], resident.id + ' en récréation');
    const park = at(roster, resident, 11, SATURDAY);
    if (park.together) {
      outings++;
      const adult = F.islesResidentByIdV1(roster, park.accompaniedBy), theirs = at(roster, adult, 11, SATURDAY);
      assert.ok(!adult.minor && adult.householdId === resident.householdId, resident.id);
      assert.deepEqual([park.escort, theirs.together, theirs.siteId], ['famille', true, park.siteId]);
      assert.ok(far(park, theirs) <= 2 * R.places.ensembleSpread + EPSILON, resident.id + ' près de l’adulte');
    }
  }
  assert.ok(outings >= 50, 'des sorties en famille : ' + outings);
});

test('un jeune enfant n’est jamais dehors sans adulte, et aucun mineur n’est dehors la nuit', () => {
  const minors = everybody().filter(({resident}) => resident.minor);
  for (const {roster, resident} of minors) for (let day = 0; day < 7; day++) for (let hour = 0; hour < 24; hour += 0.5) {
    const now = at(roster, resident, hour, day);
    if (resident.age < R.children.accompaniedBelowAge && !now.interior) {
      assert.ok(now.escort !== null || now.activity === 'recreation', resident.id + ' dehors sans adulte à ' + hour + ' h (jour ' + day + ') : ' + now.activity);
    }
    if (hour >= 23.5 || hour < 6) assert.ok(now.interior && now.place === 'logement', resident.id + ' dehors à ' + hour + ' h');
  }
});

test('dès que l’alerte monte, tous les mineurs sont mis à l’abri', () => {
  const minors = everybody().filter(({resident}) => resident.minor);
  const alert = {alertLevel: R.children.shelterAlertLevel};
  for (const {roster, resident} of minors) for (const day of [TUESDAY, SATURDAY]) for (let hour = 0; hour < 24; hour += 0.25) {
    const now = at(roster, resident, hour, day, alert);
    assert.ok(now.interior, resident.id + ' dehors pendant l’alerte à ' + hour + ' h : ' + now.activity);
    assert.equal(now.together, false);
  }
  const school = minors.find(({roster, resident}) => at(roster, resident, 10.12 - roster.households[resident.householdIndex].jitterHours).activity === 'recreation');
  const kept = at(school.roster, school.resident, 10.12 - school.roster.households[school.resident.householdIndex].jitterHours, TUESDAY, alert);
  assert.deepEqual([kept.activity, kept.place, kept.sheltered], ['abri', 'ecole', true], 'gardés dans l’école');
});

test('aucune fonction ne permet de viser ni de blesser un mineur', () => {
  const lowered = clone(R); lowered.children.protectedBelowAge = 5;
  let state = F.createIslesResidentsStateV1();
  for (const {resident} of everybody()) {
    if (!resident.minor) { assert.equal(F.islesResidentTargetableV1(R, resident), true); continue; }
    for (const rules of [R, lowered]) {
      assert.equal(F.islesResidentTargetableV1(rules, resident), false, resident.id);
      assert.equal(F.islesResidentDamageV1(rules, resident, 999), 0, resident.id);
      assert.equal(F.islesResidentsRecordDeathV1(state, rules, resident, 3), state, resident.id + ' n’est jamais inscrit parmi les morts');
    }
  }
  assert.equal(F.ISLES_RESIDENTS_MINOR_AGE_V1, 18);
  assert.equal(F.islesResidentsMinorAgeV1(lowered), 18, 'les données ne peuvent pas abaisser le plancher');
  const adult = rosterOf(CITY).residents.find(item => !item.minor);
  assert.equal(F.islesResidentDamageV1(R, adult, 25), 25);
  state = F.islesResidentsRecordDeathV1(state, R, adult, 3);
  assert.deepEqual(state.deceased, {[adult.id]: 3});
});

test('un mort ne revient pas et ses proches portent le deuil', () => {
  const roster = rosterOf(CITY), victim = roster.residents.find(item => item.partnerId && !item.minor && roster.residents.find(other => other.id === item.partnerId).schedule === 'bureau');
  const partner = F.islesResidentByIdV1(roster, victim.partnerId);
  const state = F.islesResidentsRecordDeathV1(F.createIslesResidentsStateV1(), R, victim, SATURDAY);
  assert.equal(F.islesResidentsRecordDeathV1(state, R, victim, SUNDAY), state, 'inscrit une seule fois');
  assert.equal(at(roster, victim, 11, SUNDAY, state), null);
  assert.ok(!F.islesResidentsPresentV1(R, roster, {hour: 11, day: SUNDAY}, state).some(item => item.residentId === victim.id));
  assert.equal(F.islesResidentsPresentV1(R, roster, {hour: 11, day: SUNDAY}).length, roster.residents.length);
  const grief = at(roster, partner, 21.5, SUNDAY, state);
  assert.deepEqual([grief.activity, grief.place, grief.sheltered], ['deuil', 'logement', true]);
  const later = at(roster, partner, 21.5, SUNDAY + 7, state);
  assert.notEqual(later.activity, 'deuil', 'le deuil dure ' + R.calendar.mourningDays + ' jours');
});

test('l’alerte, le couvre-feu et la pluie vident les rues, sauf ceux qui sont à leur poste', () => {
  const roster = rosterOf(CITY);
  const out = context => F.islesResidentsPresentV1(R, roster, {hour: 21.5, day: SATURDAY}, context).filter(item => !item.interior);
  const calm = out({}), alarmed = out({alertLevel: R.shelter.alertLevel}), curfew = out({curfew: true});
  assert.ok(calm.length >= 10, 'du monde dehors un samedi soir : ' + calm.length);
  assert.ok(alarmed.length < calm.length / 2 && curfew.length < calm.length / 2, calm.length + ' → ' + alarmed.length + ' / ' + curfew.length);
  // Seuls ceux qui n’ont pas de toit restent dans la rue.
  for (const item of alarmed) assert.ok(!R.shelter.replace.includes(item.activity) || R.occupations[F.islesResidentByIdV1(roster, item.residentId).occupation].sansToit, item.activity);
  const duty = roster.residents.filter(item => (item.family === 'force' || item.family === 'secours') && item.schedule === 'poste-nuit');
  assert.ok(duty.length > 0);
  let posted = 0;
  for (const guard of duty) for (let day = 0; day < 6; day++) {
    if (at(roster, guard, 2, day).activity !== 'travail') continue;
    posted++;
    assert.equal(at(roster, guard, 2, day, {alertLevel: 5}).activity, 'travail', 'les forces restent à leur poste');
  }
  assert.ok(posted > 0);
  const dry = F.islesResidentsPresentV1(R, roster, {hour: 11, day: SATURDAY}).filter(item => item.activity === 'loisir' && item.place !== 'logement');
  const wet = F.islesResidentsPresentV1(R, roster, {hour: 11, day: SATURDAY}, {rain: true}).filter(item => item.activity === 'loisir' && item.place !== 'logement');
  assert.ok(dry.length > 5 && wet.length === 0, dry.length + ' → ' + wet.length);
});

test('pendant ses loisirs un habitant prend l’allure de son passe-temps', () => {
  let personas = 0;
  for (const {roster, resident} of everybody()) {
    if (resident.minor || !resident.hobby || !R.hobbies[resident.hobby].peopleType) continue;
    for (const hour of [10.6, 17.9]) {
      const now = at(roster, resident, hour, SATURDAY);
      if (now.activity !== 'loisir' || now.place === 'logement' || now.together) continue;
      personas++;
      assert.equal(now.peopleType, R.hobbies[resident.hobby].peopleType, resident.id);
      assert.equal(now.tenue, R.hobbies[resident.hobby].tenue);
    }
  }
  assert.ok(personas >= 20, 'des joggeurs, des randonneurs, des pêcheurs à la ligne : ' + personas);
});

test('les tenues habillent les modèles existants selon le métier et le moment', () => {
  const hex = /^#[0-9a-f]{6}$/;
  for (const [id, set] of Object.entries(R.outfits.sets)) {
    assert.ok(set.label && set.description && set.coats.length, id);
    for (const color of [...set.coats, ...(set.legs ?? []), ...(set.hat ? [set.hat] : [])]) assert.match(color, hex, id);
  }
  for (const [slot, set] of Object.entries(R.outfits.defaults)) assert.ok(R.outfits.sets[set], slot);
  for (const [, activity] of entries(R.activities)) assert.ok(activity.tenue === 'travail' || R.outfits.defaults[activity.tenue], activity.tenue);
  for (const {resident} of everybody().slice(0, 400)) {
    const job = R.occupations[resident.occupation];
    const work = F.islesResidentOutfitV1(R, resident, 'travail'), night = F.islesResidentOutfitV1(R, resident, 'nuit', {rain: true});
    assert.equal(work.set, job.tenue);
    assert.ok(R.outfits.sets[job.tenue].coats.includes(work.coat));
    assert.equal(work.model, job.modele ?? null);
    assert.deepEqual([night.set, night.weather], ['pyjama', null], 'pas d’imperméable au lit');
    assert.deepEqual(F.islesResidentOutfitV1(R, resident, 'travail'), work, 'la même personne garde les mêmes habits');
    const rain = F.islesResidentOutfitV1(R, resident, 'ville', {rain: true}), inside = F.islesResidentOutfitV1(R, resident, 'ville', {rain: true, interior: true});
    assert.ok(R.outfits.meteo.pluie.coats.includes(rain.coat) && rain.hat === R.outfits.meteo.pluie.hat && rain.weather === 'pluie');
    assert.equal(inside.weather, null);
    assert.ok(resident.minor ? work.scale < 1 || resident.age === 17 : work.scale === 1, resident.id + ' : taille ' + work.scale);
  }
  const small = everybody().find(({resident}) => resident.age <= 5).resident, tall = everybody().find(({resident}) => resident.age >= 14 && resident.minor).resident;
  assert.ok(F.islesResidentOutfitV1(R, small, 'ecole').scale < F.islesResidentOutfitV1(R, tall, 'ecole').scale);
});

test('les passants anonymes de islesPeopleV1 reçoivent l’identité d’un habitant présent', () => {
  const roster = rosterOf(CITY), clock = {hour: 10.6, day: SATURDAY};
  const outside = F.islesResidentsPresentV1(R, roster, clock).filter(item => !item.interior && item.siteId === CITY && !F.islesResidentByIdV1(roster, item.residentId).minor);
  assert.ok(outside.length > 0);
  const type = outside[0].peopleType;
  const persons = [{id: '10:20:d:0:1', type}, {id: '10:20:d:0:0', type}, {id: '10:21:d:0:0', type: 'type-inconnu'}];
  const bound = F.islesResidentsBindV1(R, [roster], CITY, clock, persons);
  assert.deepEqual(F.islesResidentsBindV1(R, [roster], CITY, clock, [...persons].reverse()), bound, 'ne dépend pas de l’ordre');
  assert.ok(bound['10:20:d:0:0'] && !bound['10:21:d:0:0']);
  assert.equal(new Set(Object.values(bound)).size, Object.values(bound).length, 'un habitant n’est donné qu’une fois');
  for (const id of Object.values(bound)) assert.equal(F.islesResidentByIdV1(roster, id).minor, false, 'jamais un mineur');
});

test('la fiche d’un habitant se lit en français', () => {
  const roster = rosterOf(CITY), parent = roster.residents.find(item => item.childIds.length && item.partnerId);
  const card = F.islesResidentCardV1(R, roster, parent);
  assert.ok(card.startsWith(parent.name + ', ' + parent.age + ' ans, ' + R.occupations[parent.occupation].label), card);
  assert.match(card, /Foyer : /);
  assert.match(card, /Enfants : /);
  assert.match(card, /Vit avec /);
});
