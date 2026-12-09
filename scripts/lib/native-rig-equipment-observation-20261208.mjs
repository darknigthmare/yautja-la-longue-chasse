/** Read the actual V3 inline transforms in their unchanged 256 x 384 coordinates. */
import assert from 'node:assert/strict';

function rigMatrix(css) {
  const match = /^translate\(\s*([^,%]+)%\s*,\s*([^,%]+)%\s*\)\s*matrix\(([^)]+)\)$/.exec(css);
  assert.ok(match, 'The observed native rig layer must retain its registered affine transform.');
  const values = match[3].split(',').map(Number);
  assert.equal(values.length, 6);
  const [a, b, c, d, e, f] = values;
  const result = {a, b, c, d, e: e + Number(match[1]) / 100 * 256, f: f + Number(match[2]) / 100 * 384};
  assert.ok(Object.values(result).every(Number.isFinite));
  return result;
}

export function nativeRigAttachment20261208(bodyCss, equipmentCss) {
  const body = rigMatrix(bodyCss), item = rigMatrix(equipmentCss);
  const det = body.a * body.d - body.b * body.c;
  assert.ok(Number.isFinite(det) && Math.abs(det) > 1e-10, 'The observed owner bone must be invertible.');
  const x = item.e - body.e, y = item.f - body.f;
  return {
    a: (body.d * item.a - body.c * item.b) / det,
    b: (body.a * item.b - body.b * item.a) / det,
    c: (body.d * item.c - body.c * item.d) / det,
    d: (body.a * item.d - body.b * item.c) / det,
    e: (body.d * x - body.c * y) / det,
    f: (body.a * y - body.b * x) / det,
  };
}

export function assertNativeRigAttachment20261208(actual, expected, label) {
  assert.ok(Object.values(actual).every(Number.isFinite) && Object.values(expected).every(Number.isFinite));
  // CSSOM rounds serialized matrix coefficients. Bound the resulting error at
  // all source-frame corners to 0.02 native pixels, rather than comparing two
  // different animation frames as if their screen-space matrices were static.
  for (const [x, y] of [[0, 0], [256, 0], [0, 384], [256, 384]]) {
    const dx = (actual.a - expected.a) * x + (actual.c - expected.c) * y + actual.e - expected.e;
    const dy = (actual.b - expected.b) * x + (actual.d - expected.d) * y + actual.f - expected.f;
    assert.ok(Math.hypot(dx, dy) <= .02, label + ': native attachment changed relative to its owning forearm.');
  }
}
