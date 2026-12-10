import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { attachPreySprites } from './attach-sprites.mjs';

const root = new URL('../', import.meta.url);
const spriteDir = new URL('runtime/assets/sprites/', root);
const paths = [];
const window = { PREY_SPRITE_DATA: { 'assets/sprites/naru.webp': 'data:image/webp;base64,test' } };
class ReadyImage {
  set src(path) { this.path = path; paths.push(path); }
  complete = true;
  naturalWidth = 384;
  naturalHeight = 336;
}
vm.runInNewContext(readFileSync(new URL('runtime/src/prey-sprites.js', root), 'utf8'), { window, Image: ReadyImage });
const {player, entity, paint} = window.PreySprites;
let draw, scale;
const ctx = {globalAlpha: 1, save() {}, restore() {}, translate() {}, scale(x) {scale = x;}, drawImage(...args) {draw = args;}};
const state = {flags: {}, time: 1, x: 10, y: 20};
function pose(fn, ...args) {
  draw = null;
  assert.equal(fn(ctx, ...args), true);
  return draw[0].path.replace(/^assets\/sprites\/|\.webp$/g, '');
}

test('every runtime sprite resolves, has WebP bytes, and supports portable URLs', () => {
  const names = readdirSync(spriteDir).sort();
  assert.equal(paths.length, names.length);
  assert.ok(paths.includes(window.PREY_SPRITE_DATA['assets/sprites/naru.webp']));
  for (const name of names) {
    assert.equal(readFileSync(new URL(name, spriteDir)).toString('ascii', 8, 12), 'WEBP');
    assert.ok(paths.includes('assets/sprites/' + name) || name === 'naru.webp');
  }
});
test('all actor types from the runtime table and the two companion draw paths resolve', () => {
  const source = readFileSync(new URL('v0.6.0/src/prey-game-v06.js', root), 'utf8');
  const defs = source.match(/const enemyDefs=(\{[^;]+\});/)[1];
  for (const type of Object.keys(vm.runInNewContext('(' + defs + ')'))) {
    assert.ok(pose(entity, {type, x: 21, y: 20}, state, {id: 'H01'}, 0, 0.5));
    assert.equal(scale, -1);
  }
  for (const id of ['horse', 'sarii', 'cougar-track', 'snake-remains']) assert.equal(pose(paint, id, 0, 0), id);
  assert.equal(paint(ctx, 'missing', 0, 0), false);
});
test('poses follow actual chapter and player state', () => {
  const human = (id, data, weapon, name = 'Naru') =>
    pose(player, {...state, ...data}, {id, playable: name}, 10, 1, weapon, false, false);
  assert.equal(human('H02', {crouched: true}), 'naru-crouch');
  assert.equal(human('H01', {attackCd: 0.4}), 'naru-strike');
  assert.equal(human('H04', {}, 'bow'), 'naru-bow');
  assert.equal(human('H20', {}, 'flintlock'), 'naru-flintlock');
  assert.equal(human('H17', {}, 'bow', 'Taabe'), 'taabe-mounted');
  assert.equal(human('H17', {attackCd: 0.3}, 'bow', 'Taabe'), 'taabe-mounted-spear');
  const feral = (id, data = {}, moving = false) =>
    pose(player, {...state, ...data}, {id, playable: 'Feral Predator'}, 10, 1, 'wrist', moving, false);
  assert.equal(feral('F01'), 'feral');
  assert.equal(feral('F01', {}, true), 'feral-walk');
  assert.equal(feral('F01', {crouched: true}), 'feral-crouch');
  assert.equal(feral('F01', {shield: true}), 'feral-guard');
  assert.equal(feral('F01', {attackCd: 0.2}), 'feral-attack');
  assert.equal(feral('F11', {flags:{maskLost: true}}), 'feral-unmasked');
  assert.equal(feral('F14', {crouched: true}), 'feral-unmasked-crouch');
  assert.equal(feral('F15'), 'feral-injured');
  assert.equal(pose(entity, {type:'feral',x:21,y:20}, {...state,flags:{feralArmSevered:true}}, {id:'H21'}, 0, 1), 'feral-injured');
});
test('locomotion follows displacement and combat reactions use local action time', () => {
  const hunter = {id: 'F01', playable: 'Feral Predator'};
  const human = {id: 'H01', playable: 'Naru'};
  assert.equal(pose(player, state, human, 10, 1, 'bow', -1, false), 'naru-walk');
  assert.equal(scale, -1);
  assert.equal(pose(player, {...state, rangedCd: 0.5}, human, 10, 1, 'bow', -1, false), 'naru-bow');
  assert.equal(pose(window.PreySprites.dog, 10, 45, -1, 0.2), 'sarii-run');
  assert.equal(scale, -1);
  assert.equal(pose(window.PreySprites.dog, 10, 45, 0, 0.2), 'sarii');
  assert.equal(pose(player, {...state, damageCd: 0.43}, hunter, 10, 1, 'wrist', 0, false), 'feral-hit');
  assert.equal(draw[1], 0);
  assert.equal(pose(player, {...state, attackCd: 0.03}, hunter, 10, 1, 'wrist', 0, false), 'feral-attack');
  assert.equal(draw[1], 288);
});
test('hooks preserve a compilable distribution and reject a source mismatch', () => {
  const source = readFileSync(new URL('v0.6.0/src/prey-game-v06.js', root), 'utf8');
  new vm.Script(attachPreySprites(source));
  assert.throws(() => attachPreySprites(source.replace('function drawSarii(x,y){', '')), /Unrecognized/);
});
