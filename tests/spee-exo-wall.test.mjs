import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {api, copy, jd, scene} from './spee-exo-fixture.mjs';

const {ExoHuntSession, EXO_HUNT_KEY, newExoHuntState, encodeExoHuntState, readExoHuntState, validExoHuntState,
  recordExoTake, hangExoTrophies, exoCarried, exoTrophies, atTrophyWall} = api;
const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)),
  contents: `export * from './TrophyWall'; export * as T from 'three';
    export {hangarBlocked} from './Hangar'; export {FLAGSHIP_HULL_IDS, flagshipHull} from '../systems/flagshipHulls';`},
  bundle: true, format: 'esm', platform: 'node', write: false, loader: {'.json': 'json'}});
const wall = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const face = {unseen: false, cloaked: false, challenged: true, distance: 2};
const front = {x: 5, z: 18};

/** Two genuine kills, both skulls taken, then the shuttle comes home. */
function harvest() {
  const s = scene('stalker');
  let save = recordExoTake({...newExoHuntState(), tick: 10}, s.h, s.a, 'blade', face, jd);
  const other = scene('alpha');
  save = recordExoTake({...save, tick: 9000}, other.h, other.a, 'blade', face, jd);
  const takes = save.takes.map(t => ({...t, takenJd: jd + 1}));
  save = {...save, takes, honor: takes.reduce((n, t) => n + t.value, 0)};
  assert.equal(takes.length, 2);
  assert.ok(validExoHuntState(save));
  return save;
}
function memory(raw) {
  const data = new Map(raw ? [[EXO_HUNT_KEY, raw]] : []);
  return {getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v)};
}

test('hanging moves every carried skull once, and pays nothing', () => {
  const save = harvest();
  assert.equal(exoCarried(save).length, 2);
  const hung = hangExoTrophies(save, jd + 5);
  assert.ok(validExoHuntState(hung));
  assert.equal(hung.honor, save.honor);
  assert.deepEqual(hung.takes.map(t => t.hungJd), [jd + 5, jd + 5]);
  assert.equal(exoCarried(hung).length, 0);
  assert.equal(exoTrophies(hung).length, 2);
  assert.equal(hangExoTrophies(hung, jd + 9), hung);
  assert.equal(hangExoTrophies(save, NaN), save);
});

test('the wall accepts only skulls that were taken, on a real date', () => {
  const save = harvest(), [a, b] = save.takes;
  const honor = a.value;
  assert.ok(validExoHuntState({...save, honor, takes: [a, {...b, takenJd: null}]}));
  assert.equal(validExoHuntState({...save, honor, takes: [a, {...b, takenJd: null, hungJd: jd}]}), false);
  for (const hungJd of [undefined, 0, Infinity, '1']) assert.equal(validExoHuntState({...save, takes: [a, {...b, hungJd}]}), false);
});

test('a V1 register keeps its trophies, aboard the shuttle, and is written back in the current version', () => {
  const save = harvest();
  const old = copy({...save, version: 1, takes: save.takes.map(({hungJd, ...t}) => { assert.equal(hungJd, null); return t; })});
  const raw = JSON.stringify(old), read = readExoHuntState(raw);
  assert.deepEqual(read, {status: 'ok', state: save});
  assert.equal(JSON.parse(encodeExoHuntState(read.state, raw)).version, 3);
  assert.deepEqual(readExoHuntState(JSON.stringify({...old, takes: save.takes})), {status: 'invalid'});
  assert.deepEqual(readExoHuntState(JSON.stringify({...old, honor: old.honor + 1})), {status: 'invalid'});
  assert.deepEqual(readExoHuntState(JSON.stringify({...old, takes: [null]})), {status: 'invalid'});
});

test('the hunter hangs them by hand, in front of the wall, and a reload finds them there', () => {
  const store = memory(encodeExoHuntState(harvest(), null)), s = new ExoHuntSession(store);
  assert.equal(s.hang({x: 0, z: 17}, jd + 2), false);
  assert.equal(s.gallery({x: 0, z: 17}).carried, 2);
  assert.equal(s.hang(front, jd + 2), true);
  assert.equal(s.hang(front, jd + 3), false);
  assert.match(s.gallery(front).notice.text, /2 trophées/);
  s.aboard(9);
  assert.equal(s.gallery(front).notice, null);
  assert.ok(s.persist());
  const again = new ExoHuntSession(store).gallery(front);
  assert.deepEqual([again.carried, again.hung], [0, 2]);
});

test('the place to stand is free on every hull, away from the report console', () => {
  for (const spec of wall.FLAGSHIP_HULL_IDS.map(id => wall.flagshipHull(id))) for (const side of [-1, 1]) {
    assert.ok(atTrophyWall({x: 5 * side, z: 18}));
    assert.equal(wall.hangarBlocked(5 * side, 18, spec), false);
  }
  for (let a = 0; a < 6.3; a += .1) assert.equal(atTrophyWall({x: 2.1 * Math.cos(a), z: 17 + 2.1 * Math.sin(a)}), false);
});

test('best skull first at eye level, one mount each, then the gaze finds it', () => {
  const save = hangExoTrophies(harvest(), jd + 5), order = wall.wallOrder(save.takes);
  assert.deepEqual(order.map(t => t.value), [...order.map(t => t.value)].sort((a, b) => b - a));
  assert.equal(new Set(wall.trophySlots.map(p => p.x + ',' + p.y)).size, 48);
  assert.ok(wall.trophySlots.every(p => Math.abs(p.x) < 9.6 && Math.abs(p.x) > 3.7));
  const {T, TrophyWall, trophySlots} = wall, scene3 = new T.Scene(), eye = new T.PerspectiveCamera(), w = new TrophyWall(scene3);
  eye.position.set(trophySlots[0].x, 1.86, 18); eye.lookAt(trophySlots[0].x, trophySlots[0].y, 20);
  w.update(save.takes, 0, eye, true);
  assert.equal(w.sight.id, order[0].id);
  const skulls = w.root.children.filter(o => o.isInstancedMesh).slice(2);
  assert.equal(skulls.reduce((n, m) => n + m.count, 0), 2);
  w.update(save.takes, 1, eye, false);
  assert.equal(w.sight, undefined);
  w.dispose();
  assert.equal(scene3.children.length, 0);
});

test('only a new arrival is animated, never a wall found on coming aboard', () => {
  const save = harvest(), {T, TrophyWall} = wall, eye = new T.PerspectiveCamera(), scale = w => {
    const m = new T.Matrix4(), v = new T.Vector3(), out = [];
    for (const mesh of w.root.children.filter(o => o.isInstancedMesh).slice(2)) for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m); out.push(v.setFromMatrixPosition(m).z);
    }
    return out;
  };
  const w = new TrophyWall(new T.Scene()), hung = hangExoTrophies(save, jd + 5);
  w.update(save.takes, 1, eye, false);
  assert.deepEqual(scale(w), []);
  w.update(hung.takes, 2, eye, false);
  assert.ok(scale(w).some(z => z < 20));
  w.update(hung.takes, 5, eye, false);
  assert.ok(scale(w).every(z => z > 20.4));
  const still = new TrophyWall(new T.Scene());
  still.update(hung.takes, 1, eye, false);
  assert.ok(scale(still).every(z => z > 20.4));
});

test('Le porteur ouvre 24 supports en hauteur, chaque crâne est unique et la visée atteint le dernier',()=>{
  const {T,TrophyWall,extendedSlots,trophySlots,wallOrder}=wall;
  assert.equal(extendedSlots.length,72);
  assert.deepEqual(extendedSlots.slice(0,48),trophySlots);
  assert.equal(new Set(extendedSlots.map(t=>t.x+'/'+t.y)).size,72);
  assert.ok(extendedSlots.every(p=>Math.abs(p.x)<9.6&&Math.abs(p.x)>3.7&&p.y<7.5));
  const take=hangExoTrophies(harvest(),jd+5).takes[0];
  const rows=Array.from({length:78},(_,i)=>({...take,tick:i+1,value:98-i,id:'crâne-'+i}));
  const order=wallOrder(rows,true);
  assert.equal(order.length,72);
  assert.deepEqual(order.slice(0,48),wallOrder(rows));
  const group=new T.Group(),panel=new TrophyWall(group),eye=new T.PerspectiveCamera();
  const top=extendedSlots.at(-1);
  eye.position.set(top.x,1.9,15.2);eye.lookAt(top.x,top.y,top.z-.3);
  const count=()=>panel.root.children.filter(n=>n.isInstancedMesh).slice(2).reduce((a,c)=>a+c.count,0);
  panel.update(rows,0,eye,true);assert.equal(count(),48);
  panel.update(rows,1,eye,true,false,true);assert.equal(count(),72);
  assert.equal(panel.sight.id,order.at(-1).id);
  panel.update([...rows],1.2,eye,true,false,true);
  assert.ok(panel.arriving.size>0);
  panel.update(panel.source,1.2,eye,true,true,true);
  assert.equal(panel.arriving.size,0);
  panel.update(rows,2,eye,true,false,false);assert.equal(count(),48);
  panel.dispose();assert.equal(group.children.length,0);
});
