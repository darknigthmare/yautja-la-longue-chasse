import * as T from 'three';

/** A flat disc of radius 1 whose edge fades out: the shade under a body when nothing casts a real shadow.
 * Its material needs `vertexColors` and `transparent`. */
export function contactDisc() {
  const g = new T.RingGeometry(.001, 1, 20, 4).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) c.set([1, 1, 1, 1 - T.MathUtils.smoothstep(Math.hypot(p.getX(i), p.getZ(i)), .45, 1)], i * 4);
  return g.setAttribute('color', new T.BufferAttribute(c, 4));
}
