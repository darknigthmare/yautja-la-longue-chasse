import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {forged, matter, matterOf, softBox, softRod} from '../app/game/spee/ExoMatter.ts';

/** Volume enclosed by a shape, after checking that every edge is shared by two faces turned the same way. */
function closedVolume(geometry, name) {
  const at = geometry.attributes.position, index = geometry.index, ids = new Map(), edges = new Map(), v = new T.Vector3();
  const id = i => { const key = [0, 1, 2].map(k => Math.round(at.getComponent(i, k) * 1e6)).join(); if (!ids.has(key)) ids.set(key, ids.size); return ids.get(key); };
  let volume = 0;
  for (let i = 0; i < (index?.count ?? at.count); i += 3) {
    const n = [0, 1, 2].map(k => index ? index.getX(i + k) : i + k), [a, b, c] = n.map(k => new T.Vector3().fromBufferAttribute(at, k)), t = n.map(id);
    volume += a.dot(v.crossVectors(b, c)) / 6;
    if (new Set(t).size < 3) continue;
    for (let k = 0; k < 3; k++) { const from = t[k], to = t[(k + 1) % 3]; edges.set(from + '>' + to, (edges.get(from + '>' + to) ?? 0) + 1); }
  }
  for (const [edge, count] of edges) { const [from, to] = edge.split('>'); assert.equal(edges.get(to + '>' + from), count, name + ' : arête ouverte ' + edge); }
  return volume;
}

test('une boîte adoucie reste fermée, tournée vers le dehors, et garde ses dimensions', () => {
  for (const size of [[.1, .06, .2], [.02, .02, .02], [.3, .003, .01]]) {
    const plain = new T.BoxGeometry(...size).rotateX(.4).translate(.1, .2, -.3); plain.computeBoundingBox();
    const soft = softBox(plain.clone()); soft.computeBoundingBox();
    const whole = size[0] * size[1] * size[2], volume = closedVolume(soft, size.join('×'));
    assert.ok(volume > whole * .6 && volume < whole, size + ' : ' + volume);
    assert.ok(soft.boundingBox.min.distanceTo(plain.boundingBox.min) < .009 && soft.boundingBox.max.distanceTo(plain.boundingBox.max) < .009, size.join());
  }
});

test('un fût adouci reste fermé et tourné vers le dehors, même en pointe', () => {
  for (const [r1, r0, long] of [[.03, .03, .2], [.01, .03, .12], [.0003, .0066, .05], [.05, .05, .004]]) {
    const volume = closedVolume(softRod(r1, r0, long, 14), [r1, r0, long].join('/')), whole = Math.PI * long / 3 * (r1 * r1 + r1 * r0 + r0 * r0);
    assert.ok(volume > whole * .55 && volume < whole * 1.01, [r1, r0, long, volume, whole].join(' '));
  }
});

test('chaque teinte de l’arsenal est lue comme sa vraie matière', () => {
  for (const [hex, kind] of [[0x5f5040, 'bronze'], [0x7a674f, 'bronze'], [0x8f8568, 'bronze'], [0x9c6f35, 'bone'], [0xb9b28a, 'bone'], [0xb0702c, 'enamel'], [0x8a5a38, 'bronze'], [0x9aa0a4, 'steel']]) assert.equal(matterOf(hex), kind, hex.toString(16));
  assert.equal(new Set(Object.values(matter)).size, 6);
});

test('la forge marque chaque sommet et laisse les parties lumineuses intactes', () => {
  const root = new T.Group(), made = new T.BoxGeometry(.1, .1, .1), count = made.attributes.position.count, colors = new Float32Array(count * 3);
  const steel = new T.Color(0x9aa0a4), skin = new T.Color(0xb9b28a);
  for (let i = 0; i < count; i++) (i < 12 ? steel : skin).toArray(colors, i * 3);
  made.setAttribute('color', new T.BufferAttribute(colors, 3));
  const glow = new T.MeshBasicMaterial({vertexColors: true}), lamp = new T.BoxGeometry(.01, .01, .01);
  root.add(new T.Mesh(made, new T.MeshStandardMaterial({vertexColors: true})), new T.Mesh(lamp, glow));
  assert.equal(forged(root, .5), root);
  const marks = made.attributes.matter; assert.equal(marks.count, count);
  assert.equal(marks.getX(0), matter.steel); assert.equal(marks.getX(count - 1), matter.bone);
  assert.equal(root.children[1].material, glow); assert.equal(lamp.attributes.matter, undefined);
  assert.match(root.children[0].material.customProgramCacheKey(), /^forged-/);
});
