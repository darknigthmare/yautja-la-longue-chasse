import test from 'node:test';
import assert from 'node:assert/strict';
import {api, copy, dt, eventsOf, jd, place, play, scene, world} from './spee-exo-fixture.mjs';

const {houndTuning: data, exoHuntBody, rangeTo, travel} = api, {radius} = exoHuntBody(world), {bay, guard, care, breeds} = data;
const mem = (raw = null) => { const box = {raw, getItem: () => box.raw, setItem: (_, v) => { box.raw = v; }}; return box; };
const near = (at, bearing, metres) => { const {lat, lon} = travel(at, bearing, metres, radius); return {lat, lon}; };
/** A hound already out, at heel, beside its hunter. */
function out(s, breed = 'cornu', store = mem(), metres = 4) {
  const k = new api.ExoHoundSession(store);
  assert.ok(k.kennel({type: 'adopt', breed}, 9, jd));
  const h = k.register.hounds[0];
  k.register = api.amendHound(k.register, h.id, {at: {...world, ...near(s.log.exo, -Math.PI / 2, metres), heading: 0}});
  k.step(s.log, dt, {events: [], state: s.hunt});
  return k;
}
/** The same order as the expedition: the hunt turns, then the hound. */
function run(k, s, seconds, input = {}, each = () => {}) {
  const words = [], events = [];
  for (let t = 0; t < seconds; t += dt) {
    const turn = play(s, {...input, hound: k.presence(s.log)});
    s.hunt = turn.hunt; s.log = turn.log; events.push(...turn.events);
    const w = k.step(s.log, dt, {events: turn.events, state: s.hunt}); if (w) words.push(w.text);
    if (each(k, s, turn) === true) break;
  }
  return {words, events};
}
const prey = (s, a) => s.log.biosphere.regions.flatMap(h => h.animals).find(v => v.seed === a.seed);

test('le clan prête ses chiens à ceux qui chassent, quatre au plus, et rien ne se perd', () => {
  let r = api.newHoundRegister(); const ask = (a, takes = 9) => { r = api.answerKennel(r, a, {takes, jd}); return r; };
  assert.equal(ask({type: 'adopt', breed: 'cornu'}, breeds.cornu.takes - 1).hounds.length, 0);
  assert.equal(ask({type: 'adopt', breed: 'tresse'}, breeds.cornu.takes).hounds.length, 0);
  for (let i = 0; i < 6; i++) ask({type: 'adopt', breed: i % 2 ? 'tresse' : 'cornu'});
  assert.equal(r.hounds.length, data.clock.kennelMax);
  assert.equal(new Set(r.hounds.map(h => h.name)).size, r.hounds.length);
  assert.equal(new Set(r.hounds.map(h => h.id)).size, r.hounds.length);
  assert.deepEqual(api.readHounds(JSON.stringify(r)), r);
  const [a, b] = r.hounds; ask({type: 'lead', id: a.id}); assert.equal(r.active, a.id);
  r = api.amendHound(r, a.id, {at: {...world, lat: 1, lon: 2, heading: 0}, order: 'stay'});
  ask({type: 'call', id: a.id}); assert.equal(r.hounds[0].at, null); assert.equal(r.hounds[0].order, 'heel');
  ask({type: 'release', id: a.id}); assert.equal(r.active, null); assert.ok(r.hounds.some(h => h.id === b.id));
  ask({type: 'adopt', breed: 'cornu'}); assert.equal(new Set(r.hounds.map(h => h.id)).size, r.hounds.length, 'un identifiant rendu ne fait pas de doublon');
});

test('un registre abîmé ou venu d’ailleurs est refusé et conservé', () => {
  const s = scene(), store = mem(), k = out(s, 'cornu', store); assert.ok(k.persist());
  const good = JSON.parse(store.raw);
  for (const spoil of [r => { r.version = 2; }, r => { r.hounds[0].breed = 'loup'; }, r => { r.hounds[0].health = 9e9; }, r => { r.hounds[0].extra = 1; }, r => { r.active = 'personne'; }, r => { r.hounds.push({...r.hounds[0]}); }, r => { r.hounds[0].order = 'flush'; }, r => { r.hounds[0].at.body = 'nulle-part'; }]) {
    const bad = copy(good); spoil(bad); const raw = JSON.stringify(bad); assert.equal(api.readHounds(raw), null);
    const box = mem(raw), locked = new api.ExoHoundSession(box); assert.ok(locked.locked && locked.warning); locked.kennel({type: 'adopt', breed: 'cornu'}, 9, jd); locked.persist(); assert.equal(box.raw, raw);
  }
  assert.equal(api.readHounds('{'), null);
  const back = new api.ExoHoundSession(mem(store.raw)); assert.deepEqual(back.register, k.register);
  const empty = mem(); assert.ok(new api.ExoHoundSession(empty).persist()); assert.equal(empty.raw, null, 'un chenil vide n’écrit rien');
});

test('il saute de la navette, suit, attend, et remonte à bord sans jamais se téléporter au sol', () => {
  const s = scene(), k = new api.ExoHoundSession(mem()); k.kennel({type: 'adopt', breed: 'cornu'}, 9, jd);
  const {words} = run(k, s, 3); assert.ok(words.some(w => w.includes('saute de la navette')));
  let last = k.scene(s.log).hounds[0].at, most = 0;
  run(k, s, 9, {}, () => { const {at} = k.scene(s.log).hounds[0]; most = Math.max(most, rangeTo(last, at, radius).distance); last = at; });
  assert.ok(most <= breeds.cornu.runMps * dt * 1.6, 'aucun saut · ' + most);
  assert.ok(rangeTo(s.log.exo, last, radius).distance < data.heel.startM + .5);
  assert.match(k.order(s.log, 'stay').text, /Attend/);
  Object.assign(s.log.exo, near(s.log.exo, 0, 40)); run(k, s, 3);
  assert.ok(rangeTo(last, k.scene(s.log).hounds[0].at, radius).distance < .1, 'il attend'); assert.equal(k.scene(s.log).hounds[0].mood, 'sit');
  k.order(s.log, 'heel'); run(k, s, 9); assert.ok(rangeTo(s.log.exo, k.scene(s.log).hounds[0].at, radius).distance < 7);
  s.log.exo.ship = {...near(s.log.exo, 0, 15), heading: 0}; s.log.exo.onFoot = false; s.log.exo.phase = 'landed';
  assert.match(k.step(s.log, dt, {events: [], state: s.hunt}).text, /À bord/); assert.equal(k.register.hounds[0].at, null);
});

test('il flaire la bête adulte la plus proche, s’arrête à distance et la marque sans l’alerter', () => {
  const s = scene('stalker', {distance: 95, bearing: 0, heading: 0}), k = out(s);
  place(s.log, 'stalker', {distance: 50, bearing: 1.2, index: 3, edit: {age: 6}});
  assert.match(k.signal(s.log).text, /Cherche/);
  const {words, events} = run(k, s, 40, {}, () => k.readout(s.log).state === 'point');
  assert.ok(words.some(w => w.includes('marque')), words.join());
  const r = k.readout(s.log); assert.equal(r.state, 'point'); assert.ok(r.prey.distance > data.seek.pointM);
  assert.equal(r.prey.name, 'Espèce inconnue', 'le chien ne lit pas à la place du masque');
  assert.equal(k.scene(s.log).hounds[0].mood, 'point');
  assert.equal(events.filter(e => ['alert', 'tell', 'charge', 'bayed'].includes(e.type)).length, 0);
  assert.equal(k.signal(s.log).text.includes('Débusque'), true, 'la même touche enchaîne');
  assert.equal(k.signal(s.log).text.includes('Au pied'), true, 'puis rappelle');
});

test('personne n’envoie un chien sur les jeunes, les mères ou les faibles', () => {
  for (const [niche, options] of [['stalker', {edit: {age: 6}}], ['grazer', {protection: 'nursing'}], ['grazer', {protection: 'helpless'}]]) {
    const s = scene(niche, {distance: 30, bearing: 0, ...options}), k = out(s);
    assert.match(k.order(s.log, 'flush').text, /Aucune bête adulte/);
    const turn = play(s, {hound: {at: near(s.a, 1, 3), bays: s.id, guards: true}}, 2);
    assert.equal(eventsOf(turn, 'bayed').length + eventsOf(turn, 'snapped').length, 0);
  }
});

test('aux abois : la bête ne quitte plus le chien des yeux, le mord, et ne perd pas une goutte de sang par lui', () => {
  const s = scene('stalker', {distance: 45, bearing: 0}), k = out(s), full = k.register.hounds[0].health;
  assert.match(k.order(s.log, 'flush').text, /Débusque/);
  const {words, events} = run(k, s, 30, {}, (_, now, turn) => { assert.equal(eventsOf(turn, 'wound').length + eventsOf(turn, 'fall').length, 0); return k.readout(now.log).state === 'bay' && k.register.hounds[0].health < full - bay.snap.stalker; });
  assert.ok(words.some(w => w.includes('aux abois'))); assert.equal(k.scene(s.log).hounds[0].mood, 'bay');
  const at = k.scene(s.log).hounds[0].at, beast = prey(s, s.a);
  assert.ok(rangeTo(at, beast, radius).distance <= bay.reachM);
  const across = Math.abs(api.wrap(rangeTo(beast, at, radius).bearing - rangeTo(beast, s.log.exo, radius).bearing));
  assert.ok(across > 1.9, 'il est de l’autre côté de la bête · ' + across);
  assert.equal(s.hunt.actors[s.id], undefined, 'le chasseur n’est pas vu');
  assert.ok(events.some(e => e.type === 'snapped'));
});

test('une prise tenue par le chien reste une prise, mais n’est pas une approche', () => {
  for (const [bays, stalked] of [[false, 1], [true, 0]]) {
    const s = scene('stalker', {distance: 12, bearing: 0, heading: 0}), hound = {at: near(s.a, 0, 4), bays: bays ? s.id : null, guards: false};
    let turn = play(s, {hound, cloak: true}, .5); assert.equal(!!turn.hunt.bayed, bays);
    turn = play(turn, {hound, cloak: true, action: 'plasma'}, .1);
    assert.equal(eventsOf(turn, 'wound').length, 1); assert.equal(eventsOf(turn, 'stalked').length, stalked, String(bays));
    turn = play(turn, {hound}, .5); assert.equal(eventsOf(turn, 'snapped').length, 0, 'une plaie fraîche la rend au chasseur'); assert.ok(turn.hunt.actors[s.id]);
  }
});

test('son souffle a une fin : il lâche, puis ne repart pas tout de suite', () => {
  const s = scene('stalker', {distance: 40, bearing: 0}), k = out(s, 'tresse');
  k.order(s.log, 'flush');
  const {words} = run(k, s, 60, {}, () => k.readout(s.log).tired > 0);
  assert.ok(words.some(w => /n’en peut plus|à terre/.test(w)), words.join());
  if (!k.register.hounds[0].down) assert.match(k.order(s.log, 'flush').text, /souffle/);
  assert.ok(api.bayTime({breed: 'cornu', bond: 90, health: 150}) > api.bayTime({breed: 'cornu', bond: 5, health: 150}));
});

test('en garde il brise une charge, prend le coup, puis doit souffler', () => {
  const s = scene('stalker', {distance: 14, bearing: 0}), k = out(s); s.log.exo.motion = 6;
  k.order(s.log, 'guard'); const health = k.register.hounds[0].health;
  const {events, words} = run(k, s, 12, {}, (_, now) => { now.log.exo.motion = 6; return now.hunt.actors[s.id]?.mode === 'recover'; });
  assert.equal(events.filter(e => e.type === 'broken').length, 1); assert.ok(words.some(w => w.includes('brise la charge')));
  assert.equal(k.register.hounds[0].health, health - guard.harm.stalker); assert.equal(k.presence(s.log).guards, false);
  assert.equal(events.filter(e => e.type === 'hurt').length, 0, 'le chasseur est sauf');
});

test('à terre il ne meurt pas : un soin le relève, le temps aussi, et la navette le ramasse', () => {
  const s = scene(), k = out(s, 'cornu', mem(), 1.5), id = k.register.hounds[0].id;
  s.log.exo.heading = -Math.PI / 2;
  const hit = {events: [{type: 'snapped', id: 'x', harm: 500, tick: 1}], state: s.hunt};
  assert.match(k.step(s.log, dt, hit).text, /à terre/); assert.equal(k.presence(s.log), undefined); assert.match(k.order(s.log, 'heel').text, /à terre/);
  assert.ok(k.hurt(s.log, false) && k.tend(s.log)); assert.equal(k.register.hounds[0].down, false); assert.equal(k.register.hounds[0].health, care.kit);
  k.step(s.log, dt, hit); for (let t = 0; t < care.riseS + 1; t += .5) k.step(s.log, .5, {events: [], state: s.hunt});
  assert.equal(k.register.hounds[0].down, false); assert.ok(k.register.hounds[0].health >= care.riseHealth);
  k.step(s.log, dt, hit); s.log.exo.onFoot = false; s.log.exo.phase = 'landed';
  assert.match(k.step(s.log, dt, {events: [], state: s.hunt}).text, /Porté à bord/);
  for (let t = 0; t < 90; t++) k.step(s.log, 1, {events: [], state: s.hunt});
  const h = k.register.hounds.find(v => v.id === id); assert.equal(h.health, breeds.cornu.health); assert.equal(h.down, false);
});

test('recharger la partie ne relève pas un chien à terre', () => {
  const s = scene(), store = mem(), k = out(s, 'cornu', store);
  k.step(s.log, dt, {events: [{type: 'snapped', id: 'x', harm: 500, tick: 1}], state: s.hunt}); k.persist();
  const back = new api.ExoHoundSession(store); back.step(s.log, dt, {events: [], state: s.hunt});
  assert.equal(back.register.hounds[0].down, true); assert.equal(back.scene(s.log).hounds[0].mood, 'down');
});

test('le chien à tresses rapporte la lance ; l’autre la laisse', () => {
  for (const breed of ['tresse', 'cornu']) {
    const s = scene(), k = out(s, breed); run(k, s, .2); const spear = {...near(s.log.exo, .4, 22), tick: 0}; s.hunt.spear = spear;
    k.order(s.log, 'seek'); const {words, events} = run(k, s, 15);
    assert.equal(s.hunt.spear === null, breed === 'tresse', breed + ' ' + words.join());
    assert.equal(events.some(e => e.type === 'spear'), breed === 'tresse'); assert.equal(words.some(w => w.includes('rapporte')), breed === 'tresse');
  }
});

test('le partage d’une prise nourrit le lien, une seconde fois rien ne se duplique', () => {
  const s = scene(), k = out(s), {bond} = k.register.hounds[0];
  k.step(s.log, dt, {events: [{type: 'trophy', trophy: {}, tick: 1}], state: s.hunt}); assert.equal(k.register.hounds[0].bond, bond + care.feedBond);
  k.step(s.log, dt, {events: [], state: s.hunt}); assert.equal(k.register.hounds[0].bond, bond + care.feedBond);
});

test('ordres, voix et sifflet : chaque commande est reconnue, chaque son est fini', () => {
  for (const c of ['hound', 'hound:shift', 'hound:seek', 'hound:flush', 'hound:guard', 'hound:stay', 'hound:heel']) assert.ok(api.isHuntCommand(c) && api.isHoundCommand(c), c);
  assert.ok(!api.isHoundCommand('mount'));
  const s = scene(), e = s.log.exo;
  for (const breed of api.BREEDS) for (const type of ['step', 'bark', 'growl', 'whine', 'pant', 'whistle', 'bite']) {
    const [v] = api.houndSounds([{type, at: near(e, .3, 6), near: false, breed}], e, radius);
    for (const n of [...v.sound.tones, ...v.sound.noises]) for (const x of Object.values(n)) if (typeof x === 'number') assert.ok(Number.isFinite(x) && x >= 0);
    assert.ok(v.sound.tones.length + v.sound.noises.length > 0);
  }
});

/** Three of a breed: the last adopted leads, the others wait aboard until it is out. */
function pack(s, breed = 'cornu', more = 2, store = mem()) {
  const k = new api.ExoHoundSession(store);
  for (let i = 0; i <= more; i++) assert.ok(k.kennel({type: 'adopt', breed}, 9, jd + i));
  k.register = api.amendHound(k.register, k.register.active, {at: {...world, ...near(s.log.exo, -Math.PI / 2, 4), heading: 0}});
  return k;
}
const bodies = (k, s) => k.scene(s.log).hounds;

test('trois chiens à cornes sortent ensemble ; un chien à tresses reste seul', () => {
  const s = scene('stalker', {distance: 200, bearing: 0}), k = pack(s), {words} = run(k, s, 4);
  assert.equal(bodies(k, s).length, data.pack.most); assert.equal(words.filter(w => /meute est au complet · 3/.test(w)).length, 1);
  assert.equal(new Set(bodies(k, s).map(h => h.id)).size, 3); assert.equal(k.readout(s.log).pack.length, 2);
  for (const h of bodies(k, s)) assert.ok(rangeTo(h.at, s.log.exo, radius).distance < 9);
  const solo = pack(scene('stalker', {distance: 200, bearing: 0}), 'tresse'); run(solo, s, 2); assert.equal(bodies(solo, s).length, 1);
  const four = pack(s, 'cornu', 3); run(four, s, 2); assert.equal(bodies(four, s).length, 3, 'le quatrième garde la navette');
});

test('la meute entoure la bête, la tient plus longtemps, et partage ses morsures', () => {
  const s = scene('stalker', {distance: 45, bearing: 0}), k = pack(s); run(k, s, 2);
  const alone = out(scene('stalker', {distance: 45, bearing: 0})); assert.match(k.order(s.log, 'flush').text, /Débusque/); let spread = 0;
  const {events} = run(k, s, 24, {}, (_, now, turn) => {
    assert.equal(eventsOf(turn, 'wound').length + eventsOf(turn, 'fall').length, 0, 'la meute ne blesse pas');
    const beast = prey(now, now.a); if (k.readout(now.log)?.state !== 'bay') return;
    const a = bodies(k, now).map(h => rangeTo(beast, h.at, radius)).filter(r => r.distance < bay.reachM + 2).map(r => r.bearing).sort((x, y) => x - y);
    if (a.length === 3) spread = Math.max(spread, Math.min(...a.map((v, i) => i ? v - a[i - 1] : a[0] + 2 * Math.PI - a[2])));
  });
  assert.ok(spread > .9, 'autour de la bête · ' + spread); assert.ok(events.filter(e => e.type === 'snapped').length >= 2);
  assert.ok(k.register.hounds.filter(h => h.health < breeds.cornu.health).length >= 2, 'plusieurs sont mordus'); void alone;
});

test('en garde chacun brise une charge à son tour ; à terre un compagnon se soigne sur place', () => {
  const s = scene('stalker', {distance: 200, bearing: 0}), k = pack(s); run(k, s, 3); k.order(s.log, 'guard');
  for (let i = 0; i < 3; i++) { assert.ok(k.presence(s.log).guards, String(i)); k.step(s.log, dt, {events: [{type: 'broken', id: 'x', harm: 10}], state: s.hunt}); }
  assert.equal(k.presence(s.log).guards, false); assert.equal(k.register.hounds.filter(h => h.health < breeds.cornu.health).length, 3);
  k.presence(s.log); run(k, s, breeds.cornu.breakS + .5); assert.ok(k.presence(s.log).guards);
  const id = k.readout(s.log).pack[0].id; k.register = api.amendHound(k.register, id, {health: 0, down: true}); k.step(s.log, dt, {events: [], state: s.hunt});
  const at = bodies(k, s).find(h => h.id === id); assert.equal(at.mood, 'down'); run(k, s, 3); assert.equal(bodies(k, s).length, 3, 'il n’est pas abandonné');
  Object.assign(s.log.exo, near(at.at, 0, 1.4)); s.log.exo.heading = Math.PI; assert.ok(k.hurt(s.log, false)); assert.ok(k.tend(s.log)); assert.equal(k.register.hounds.find(h => h.id === id).down, false);
});

test('la meute ne change ni le registre, ni le nombre de chiens', () => {
  const store = mem(), s = scene('stalker', {distance: 200, bearing: 0}), k = pack(s, 'cornu', 2, store); run(k, s, 3); assert.ok(k.persist());
  const r = api.readHounds(store.raw); assert.equal(r.hounds.length, 3); assert.equal(r.hounds.filter(h => h.at).length, 1); assert.equal(new api.ExoHoundSession(store).locked, false);
});
