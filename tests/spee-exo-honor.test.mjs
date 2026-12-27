import assert from 'node:assert/strict';
import test from 'node:test';
import {api, jd, site, specimen, world} from './spee-exo-fixture.mjs';

const {rejoinClan, faced, leaveClan, pursued, wayBack, HearingSlot, HEARING_KEY, codeStanding, evidence, hear, heldCodes, newHearings, readHearings, redeem, repair, shunned, honorRank, summons, worldCode} = api;
let serial = 0;
function take(over = {}) {
  const w = over.w ?? world, niche = over.niche ?? 'stalker', at = {lat: site.lat + serial * .01, lon: site.lon};
  const {radius} = api.exoHuntBody(w), {seed} = specimen(w, niche, serial++);
  const cell = api.regionOf(api.mul(api.surfaceFrame(at).up, radius)), style = over.style ?? 'ordinary', weapon = over.weapon ?? 'blade';
  return {system: w.system, body: w.body, id: api.exoResidentId({...w, ...cell}, seed), niche, ...at, tick: serial * 9000, jd, weapon, style,
    value: api.exoHonorValue(api.exoSpecies(w, niche).huntValue, style, weapon), takenJd: over.takenJd === undefined ? jd : over.takenJd, hungJd: null};
}
const hunt = (takes, honor) => ({...api.newExoHuntState(), tick: 1e7, takes, honor: honor ?? takes.reduce((n, t) => n + (t.takenJd === null ? 0 : t.value), 0)});
const fault = style => take({style, takenJd: null});
const obey = {face: {style: 'duel'}, silent: {style: 'stalk'}, cold: {}, blade: {}, crown: {niche: 'alpha'}};
const defy = {face: {style: 'stalk'}, silent: {style: 'duel'}, cold: {weapon: 'plasma'}, blade: {weapon: 'lance'}, crown: {niche: 'stalker'}};

test('chaque monde garde son code, et les cinq codes existent', () => {
  assert.deepEqual(worldCode(world), worldCode({...world}));
  const seen = new Set(); for (let i = 0; i < 200; i++) seen.add(worldCode({system: 's' + i, body: 'b'}).id);
  assert.deepEqual([...seen].sort(), Object.keys(obey).sort());
});
test('deux trophées de suite tiennent un code, une entorse recommence le compte sans rien coûter', () => {
  const {id} = worldCode(world), good = () => take(obey[id]), bad = () => take(defy[id]);
  assert.equal(codeStanding(hunt([good()]), world).value, 1);
  assert.equal(codeStanding(hunt([good(), bad(), good()]), world).held, false);
  assert.equal(codeStanding(hunt([good(), {...good(), takenJd: null}]), world).held, false, 'sans prélèvement');
  const kept = hunt([good(), good(), bad()]);
  assert.equal(codeStanding(kept, world).held, true); assert.equal(heldCodes(kept), 1);
  assert.equal(kept.honor, kept.takes.reduce((n, t) => n + t.value, 0));
});
test('un rang demande l’honneur et son épreuve', () => {
  const r = newHearings(), crown = take({niche: 'alpha', style: 'duel'});
  assert.equal(honorRank(r, hunt([]), 0).name, 'Young Blood');
  assert.equal(honorRank(r, hunt([crown], 189), 0).index, 0);
  assert.equal(honorRank(r, hunt([take({niche: 'alpha', style: 'stalk'})], 400), 0).index, 0);
  assert.equal(honorRank(r, hunt([crown], 190), 0).name, 'Blooded');
  assert.equal(honorRank(r, hunt([crown], 1000), 99).index, 1, 'aucun rang ne se saute');
});
test('reconnaître coûte moins que nier, et la réparation lève le gel', () => {
  const before = [take({niche: 'alpha', style: 'duel'})], h = hunt([...before, fault('nursing')], 200), r = newHearings();
  assert.equal(summons(r, h).length, 1); assert.equal(shunned(r, h), true);
  const said = hear(r, h, 'admit', 0, jd), lied = hear(r, h, 'deny', 0, jd);
  assert.deepEqual([said.sentence.goal, lied.sentence.goal, said.verdicts[0].outcome], [2, 3, 'judgment']);
  assert.equal(said.sentence.rank, 1);
  assert.equal(hear(said, h, 'admit', 0, jd), said, 'un acte n’est jugé qu’une fois');
  const mid = hunt([...h.takes, take({style: 'duel'}), take({style: 'ordinary'})], 1000);
  assert.deepEqual(repair(said, mid), {value: 1, goal: 2, met: false}); assert.equal(redeem(said, mid), said);
  const rank = honorRank(said, mid, 99); assert.deepEqual([rank.index, rank.frozen], [1, true]);
  const done = hunt([...mid.takes, take({style: 'stalk'})]), free = redeem(said, done);
  assert.equal(free.sentence, null); assert.equal(shunned(free, done), false);
  assert.ok(readHearings(JSON.stringify(free)));
});
test('le masque excuse une chaîne ouverte par des charges, pas une tuerie', () => {
  const duel = () => take({style: 'duel'}), calm = () => take();
  const pack = hunt([duel(), duel(), calm(), fault('massacre')]), slaughter = hunt([calm(), calm(), duel(), fault('massacre')]), r = newHearings();
  assert.deepEqual([evidence(r, pack)[0].excused, evidence(r, slaughter)[0].excused], [true, false]);
  const cleared = hear(r, pack, 'deny', 0, jd);
  assert.deepEqual([cleared.sentence, cleared.verdicts[0].outcome], [null, 'cleared']);
  assert.equal(hear(r, slaughter, 'deny', 0, jd).sentence.goal, 2); assert.equal(hear(r, slaughter, 'admit', 0, jd).sentence.goal, 1);
});
test('une faute pendant la réparation bloque la fin et l’allonge, sans dépasser le plafond', () => {
  const h = hunt([fault('helpless')]), r = hear(newHearings(), h, 'deny', 0, jd);
  const worse = hunt([...h.takes, take({style: 'duel'}), take({style: 'duel'}), take({style: 'duel'}), fault('pregnant')]);
  assert.equal(repair(r, worse).met, false);
  assert.equal(hear(r, worse, 'deny', 0, jd).sentence.goal, 4);
});
test('la troisième faute jugée ferme la porte, et le retour demande des prises et un justicier', () => {
  let r = newHearings(), h = hunt([]);
  for (let i = 0; i < 3; i++) { h = hunt([...h.takes, fault('massacre')], 1000); assert.equal(r.exile, null); r = hear(r, h, 'admit', 0, jd); }
  assert.deepEqual([r.verdicts.at(-1).outcome, r.sentence, honorRank(r, h, 0).name], ['exile', null, 'Sans clan']);
  assert.ok(shunned(r, h) && pursued(r, h, 3)); assert.ok(readHearings(JSON.stringify(r)));
  const four = hunt([...h.takes, ...[1, 2, 3, 4].map(() => take({style: 'duel'}))], 1000);
  assert.equal(rejoinClan(r, four, jd), r, 'sans justicier'); assert.equal(wayBack(faced(r), h).met, false, 'sans prises');
  const home = rejoinClan(faced(r), four, jd); assert.equal(home.exile, null); assert.ok(readHearings(JSON.stringify(home)));
  const later = hunt([...four.takes, fault('massacre')]); assert.equal(hear(home, later, 'admit', 0, jd).verdicts.at(-1).outcome, 'blame', 'le compte des fautes repart');
});
test('partir soi-même garde l’honneur et le rang acquis ; une faute laissée sans réponse attire un justicier', () => {
  const h = hunt([take({niche: 'alpha', style: 'duel'})], 300), gone = leaveClan(newHearings(), h, 0, jd);
  assert.deepEqual([gone.exile.rank, gone.verdicts[0].outcome, h.honor], [1, 'left', 300]); assert.equal(leaveClan(gone, h, 0, jd), gone); assert.ok(readHearings(JSON.stringify(gone)));
  const waiting = [fault('nursing')], r = newHearings(); assert.equal(pursued(r, hunt([take()]), 3), false);
  assert.equal(pursued(r, hunt([...waiting, take(), take()]), 3), false); assert.equal(pursued(r, hunt([...waiting, take(), take(), take()]), 3), true);
});
test('registre strict : un contenu inconnu reste tel quel et ferme l’audience', () => {
  for (const bad of ['{', '{"version":2}', JSON.stringify({...newHearings(), extra: 1}), JSON.stringify({...newHearings(), sentence: {from: 0, goal: 1, rank: 0}}), JSON.stringify({...newHearings(), heard: -1})]) assert.equal(readHearings(bad), null, bad);
  const map = new Map([[HEARING_KEY, '{"version":2}']]), store = {getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v)}, slot = new HearingSlot(store);
  assert.equal(slot.locked, true); slot.persist(); assert.equal(map.get(HEARING_KEY), '{"version":2}');
  map.clear(); const open = new HearingSlot(store); open.persist(); assert.equal(map.size, 0, 'rien à écrire, rien d’écrit');
  open.register = hear(open.register, hunt([fault('massacre')]), 'admit', 0, jd); open.persist();
  assert.deepEqual(new HearingSlot(store).register, open.register);
});
