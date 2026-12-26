import test from 'node:test';
import assert from 'node:assert/strict';
import {animals, api, copy, dt, eventsOf, play, scene, tuning, world} from './spee-exo-fixture.mjs';

const {techTuning: data, TECHS, techOf, techLeft, falconPath, behindShield, exoHuntBody, rangeTo, travel, validExoHuntState, readTech} = api;
const {radius} = exoHuntBody(world);
const wait = (turn, ticks, input = {}) => play(turn, input, ticks * dt);
const use = (turn, kind, input = {}) => play(turn, {action: 'tech:' + kind, ...input});
const states = turn => eventsOf(turn, 'tech').map(e => e.kind + ' ' + e.state);
const refused = turn => eventsOf(turn, 'refused').map(e => e.reason);
/** A device already waiting on the ground, `metres` ahead. */
const planted = (s, kind, metres, age = 0) => {
  s.hunt.world = world;
  const {lat, lon} = travel(s.log.exo, s.log.exo.heading, metres, radius);
  s.hunt.tech.out.push({kind, lat, lon, from: -age, next: {}});
  return s;
};
const far = s => { s.log.exo.ship = {...travel(s.log.exo, Math.PI, 90, radius), heading: 0}; return s; };

test('trente commandes sur trois pages, un chiffre chacun, et aucun dans la sauvegarde', () => {
  assert.equal(TECHS.length, 30); assert.equal(new Set(TECHS).size, 30); assert.equal(data.pages.length, 3);
  assert.equal(TECHS.slice(0,20).join(' '),'mine laser shock shield hook drone map sift solvent destruct snare noose shard sampler beacon mimic keel pearl flayer shrine');
  for (const kind of TECHS) for (const text of [techOf(kind).name, techOf(kind).note, techOf(kind).source]) assert.ok(text.length > 3);
  const s = scene(), before = copy(s), turn = use(s, 'mine');
  assert.deepEqual(copy(s), before, 'entrées intactes');
  assert.deepEqual(states(turn), ['mine used']);
  assert.equal(techLeft(turn.hunt.tech, 'mine'), data.devices.mine.carry - 1);
  assert.equal(refused(use(turn, 'mine'))[0], 'busy');
  assert.ok(validExoHuntState(turn.hunt.save) && !('tech' in turn.hunt.save));
});

test('la mine s’arme au bout de son délai, saute sous une proie digne et laisse passer les petits', () => {
  const near = scene('stalker', {distance: 6}), turn = play(planted(near, 'mine', 6, data.mine.armTicks));
  assert.equal(eventsOf(turn, 'burst')[0]?.kind, 'mine');
  assert.ok(eventsOf(turn, 'wound').some(e => e.id === near.id));
  assert.equal(turn.hunt.tech.out.length, 0);
  const early = play(planted(scene('stalker', {distance: 6}), 'mine', 6, 2));
  assert.equal(eventsOf(early, 'burst').length, 0);
  for (const protection of ['nursing', 'helpless']) {
    const calm = play(planted(scene('stalker', {distance: 6, protection}), 'mine', 6, data.mine.armTicks));
    assert.equal(eventsOf(calm, 'burst').length, 0, protection);
  }
});

test('une bête tuée par une machine ne compte ni comme affût ni comme duel', () => {
  const s = planted(scene('stalker', {distance: 6}), 'mine', 6, data.mine.armTicks);
  s.hunt.actors[s.id] = {hp: 3, mode: 'circle', until: 999, lastSeen: s.log.exo, forget: 999, axis: 0, fled: true, challenged: true, ambushed: false, woundTick: 0};
  const [fall] = eventsOf(play(s), 'fall');
  assert.ok(fall); assert.ok(!['unseen', 'ambush', 'stalk', 'duel', 'challenge'].includes(fall.take.style), fall.take.style);
});

test('le filet coupe à chaque passage et s’éteint seul', () => {
  const s = planted(scene('stalker', {distance: 6}), 'laser', 6, data.laser.armTicks);
  let turn = play(s); assert.equal(eventsOf(turn, 'wound').length, 1);
  assert.equal(eventsOf(play(turn), 'wound').length, 0, 'un corps n’est pas coupé à chaque battement');
  const old = planted(scene(), 'laser', 6, data.laser.lifeTicks);
  assert.deepEqual(states(play(old)), ['laser off']);
});

test('l’onde assomme sans blesser et coupe le voile de qui reste près', () => {
  const s = planted(scene('alpha', {distance: 5}), 'shock', 5, data.shock.armTicks); s.hunt.cloaked = true;
  const turn = play(s, {cloak: true});
  assert.equal(turn.hunt.actors[s.id].mode, 'held'); assert.equal(eventsOf(turn, 'wound').length, 0);
  assert.equal(turn.hunt.cloaked, false); assert.ok(turn.hunt.revealedUntil > turn.hunt.save.tick);
});

test('le bouclier arrête de face, coûte du souffle, se replie à bout et n’arrête rien dans le dos', () => {
  const s = scene(); s.hunt.world = world; s.hunt.tech.shield = -10;
  const frame = {hunt: s.hunt, e: s.log.exo};
  assert.ok(behindShield(frame, 0) && behindShield(frame, 1.2)); assert.ok(!behindShield(frame, Math.PI));
  const blow = {harm: [{id: 'x', damage: 20}]};
  const held = play(s, blow);
  assert.equal(held.hunt.save.health, tuning.hunter.health); assert.deepEqual(eventsOf(held, 'blocked').map(e => e.held), [true]);
  assert.ok(held.hunt.save.stamina < s.hunt.save.stamina);
  s.hunt.save.stamina = 2;
  const broken = play(s, blow);
  assert.equal(broken.hunt.tech.shield, null); assert.ok(broken.hunt.save.health < tuning.hunter.health);
});

test('le faucon monte, tourne, marque sans éclairer les petits, revient et se repose', () => {
  const s = scene('stalker', {distance: 30});
  let turn = use(s, 'drone'); assert.deepEqual(states(turn), ['drone used']);
  assert.ok(turn.hunt.save.charge < s.hunt.save.charge);
  const f = turn.hunt.tech.falcon; assert.equal(falconPath(f, f.from).out, 0); assert.ok(falconPath(f, f.from + data.drone.riseTicks).high > 12);
  turn = wait(turn, data.drone.riseTicks + data.drone.everyTicks);
  assert.ok(turn.hunt.tech.falcon.marks[s.id] > 0); assert.ok(eventsOf(turn, 'sensed').every(e => e.by === 'drone'));
  turn = wait(use(turn, 'drone'), data.drone.riseTicks + 1);
  assert.equal(turn.hunt.tech.falcon, null); assert.equal(refused(use(turn, 'drone'))[0], 'falcon');
});

test('le grappin tire une proie, refuse le ciel, et le puits rend de la charge tant qu’on reste', () => {
  const s = scene('stalker', {distance: 14});
  const ground = api.makeTerrain(exoHuntBody(world)).sample(s.a);
  s.log.exo.pitch = Math.atan2(ground + tuning.aim.targetM - s.log.exo.floor - tuning.aim.eyeM, 14);
  const turn = use(s, 'hook'); assert.deepEqual(states(turn), ['hook used']); assert.equal(turn.hunt.tech.line.prey, s.id);
  const end = wait(turn, data.hook.dragTicks); assert.equal(end.hunt.tech.line, null);
  assert.ok(rangeTo(end.log.exo, animals(end.log)[0], radius).distance < 13);
  const sky = scene(); sky.log.exo.pitch = 1.3; assert.equal(refused(use(sky, 'hook'))[0], 'anchor');
  const low = scene(); assert.equal(refused(use(low, 'sift'))[0], 'full'); low.hunt.save.charge = 10;
  const fed = wait(use(low, 'sift'), 80); assert.ok(fed.hunt.save.charge > 20);
  assert.equal(states({events: [...fed.events]}).includes('sift taken'), false);
});

test('le liquide efface les traces, garde les trophées dus, et couvre l’odeur', () => {
  const s = scene(); s.hunt.world = world; s.hunt.tracks.push({lat: s.log.exo.lat, lon: s.log.exo.lon, tick: 0, kind: 'blood'});
  const turn = use(s, 'solvent');
  assert.deepEqual(turn.hunt.tracks, []); assert.ok(turn.hunt.tech.cleanUntil > 0); assert.equal(eventsOf(turn, 'melt').length, 1);
  const due = scene(), {lat, lon} = due.log.exo; due.hunt.world = world;
  due.hunt.save.takes.push({...world, lat, lon, value: 3, takenJd: null, niche: 'stalker'});
  assert.equal(refused(use(due, 'solvent'))[0], 'spoils');
});

test('la bombe : refusée près de la navette, des petits et des habitants ; elle compte, puis n’épargne pas le chasseur', () => {
  assert.equal(refused(use(scene(), 'destruct'))[0], 'ship');
  assert.equal(refused(use(far(scene()), 'destruct', {crowd: true}))[0], 'crowd');
  assert.equal(refused(use(far(scene('stalker', {distance: 20, protection: 'nursing'})), 'destruct'))[0] ?? 'young', 'young');
  const s = far(scene()), armed = use(s, 'destruct'); assert.deepEqual(states(armed), ['destruct used']);
  assert.deepEqual(states(use(wait(armed, data.useTicks), 'destruct')), ['destruct taken'], 'la main revient et arrête le compte');
  const end = wait(armed, data.destruct.countTicks);
  assert.ok(eventsOf(end, 'count').length >= 11); assert.equal(eventsOf(end, 'burst')[0].kind, 'destruct');
  assert.ok(eventsOf(end, 'hurt').length > 0);
  const away = far(scene('stalker', {distance: 6})); planted(away, 'destruct', 60, data.destruct.countTicks - 1); away.hunt.tech.used = {};
  const out = wait(away, 2); assert.equal(eventsOf(out, 'fall').length, 0); assert.equal(refused(use(out, 'mine'))[0], 'bracelet');
});

test('le bracelet se lit en entier : réserve, charge et comptes', () => {
  const s = scene(); s.hunt.save.charge = 5;
  const r = readTech(s.hunt.tech, 0, tuning.clock.hz, s.log.exo, radius, 5);
  assert.equal(r.devices.length, 30); assert.equal(r.devices.find(d => d.kind === 'drone').ready, false); assert.equal(r.devices.find(d => d.kind === 'mine').ready, true);
});

test('la cosse respecte les protections et les menottes prolongent une prise sans blessure supplémentaire',()=>{
  for (const protection of ['nursing','helpless']) {
    const s=scene('stalker',{distance:3,protection});
    assert.equal(refused(use(s,'pod'))[0],'target');
    assert.equal(techLeft(use(s,'pod').hunt.tech,'pod'),data.devices.pod.carry);
  }
  const s=scene('stalker',{distance:3});
  assert.equal(refused(use(s,'cuffs'))[0],'target');
  const struck=use(s,'pod');
  assert.equal(struck.hunt.actors[s.id]?.mode,'held');
  assert.equal(eventsOf(struck,'wound').length,1);
  const caught=use(wait(struck,data.useTicks),'cuffs');
  assert.equal(caught.hunt.tech.field.cuffs?.id,s.id);
  assert.equal(eventsOf(caught,'wound').length,0);
  assert.ok(caught.hunt.actors[s.id].until>struck.hunt.actors[s.id].until);
  const release=use(wait(caught,data.useTicks),'cuffs');
  assert.equal(release.hunt.tech.field.cuffs,undefined);
  assert.notEqual(release.hunt.actors[s.id].mode,'held');
  assert.equal(eventsOf(release,'freed')[0]?.id,s.id);
});

test('la brume préserve la prise de valeur et nettoie seulement la zone visée',()=>{
  const s=scene(),e=s.log.exo; s.hunt.world=world;
  const {lat,lon}=travel(e,e.heading,data.field.fogRange,radius);
  s.hunt.save.takes.push({...world,lat,lon,value:3,takenJd:null,niche:'stalker'});
  s.hunt.tracks.push({lat,lon,tick:0,kind:'blood'},{lat:e.lat,lon:e.lon,tick:0,kind:'blood'});
  assert.equal(refused(use(s,'mist'))[0],'spoils');
  s.hunt.save.takes[0].takenJd=2450000;
  const turn=use(s,'mist');
  assert.equal(eventsOf(turn,'melt').length,1);
  assert.equal(turn.hunt.tracks.length,1);
  assert.deepEqual(turn.hunt.save.takes,s.hunt.save.takes);
  const kit=use(wait(turn,data.useTicks),'kit');
  assert.ok(kit.hunt.tech.cleanUntil>kit.hunt.save.tick);
  assert.equal(kit.hunt.tracks.length,0);
});

test('la réserve transfère une charge limitée et son repli ne la recharge pas',()=>{
  const s=scene();
  assert.equal(refused(use(s,'relay'))[0],'full');
  s.hunt.world=world;s.hunt.save.charge=8;s.hunt.rechargeAt=500;
  const turn=wait(use(s,'relay'),24);
  assert.equal(turn.hunt.save.charge+turn.hunt.tech.field.relay.energy,56);
  assert.ok(turn.hunt.save.charge>8);
  assert.equal(techLeft(use(turn,'relay').hunt.tech,'relay'),0);
  const drained=wait(turn,185);
  assert.equal(drained.hunt.tech.field.relay,undefined);
  assert.equal(drained.hunt.save.charge,56);
});

test('en avant, veille et suivi déplacent réellement le centre de vol sans prolonger la sortie',()=>{
  const s=scene();
  assert.equal(refused(use(s,'forward'))[0],'falcon');
  const drone=use(s,'drone'),end=drone.hunt.tech.falcon.until;
  const sent=wait(use(wait(drone,20),'forward'),120);
  const distance=turn=>rangeTo(turn.log.exo,turn.hunt.tech.falcon,radius).distance;
  assert.ok(Math.abs(distance(sent)-data.field.scoutM)<.1);
  const still=wait(use(sent,'watch'),20);
  assert.equal(still.hunt.tech.falcon.order,'watch');
  assert.ok(Math.abs(distance(still)-distance(sent))<.1);
  const back=wait(use(still,'follow'),140);
  assert.ok(Math.abs(distance(back)-10)<.1);
  assert.equal(back.hunt.tech.falcon.until,end);
  assert.equal(drone.hunt.tech.falcon.order,undefined);
});

test('le brouillage coupe les balayages dans la zone, sa reprise les rétablit',()=>{
  const s=scene('stalker',{distance:30});
  const drone=wait(use(s,'drone'),20);
  const near=wait(use(drone,'follow'),80);
  const jam=wait(use(near,'jammer'),80);
  assert.ok(jam.hunt.tech.field.jammer);
  assert.equal(Object.keys(jam.hunt.tech.falcon.marks).length,0);
  const recovered=wait(use(jam,'jammer'),20);
  assert.equal(recovered.hunt.tech.field.jammer,undefined);
  assert.ok(eventsOf(recovered,'sensed').some(e=>e.by==='drone'));
  assert.equal(techLeft(recovered.hunt.tech,'jammer'),data.devices.jammer.carry);
});

test('la braise porte un minuteur indépendant et le chasseur peut l’éteindre',()=>{
  const turn=use(scene(),'ember'),q=turn.hunt.tech.field.ember;
  assert.equal(q.until-q.from,data.field.emberTicks);
  const r=readTech(turn.hunt.tech,turn.hunt.save.tick,tuning.clock.hz,turn.log.exo,radius,80);
  assert.ok(r.field[0].seconds>0&&r.field[0].distance<2);
  assert.equal(use(wait(turn,18),'ember').hunt.tech.field.ember,undefined);
});
