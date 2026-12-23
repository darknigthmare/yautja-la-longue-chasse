import * as T from 'three';

/** Hands above, knees drawn up, flat against a wall or a hide. Same skeleton as the walk.
 * `phase` alternates the holds, `amount` blends from the standing pose, `strain` clenches the whole body. */
export function climbPose(hunter: T.Group, phase: number, amount: number, strain = 0, stab = 0) {
  if (amount <= 0) return;
  const body = hunter.children[0], {lerp} = T.MathUtils, to = (part: string, x: number, z = 0) => {
    const r = body.getObjectByName(part)!.rotation; r.x = lerp(r.x, x, amount); r.y = lerp(r.y, 0, amount); r.z = lerp(r.z, z, amount);
  };
  body.rotation.x = lerp(body.rotation.x, -.06 - .1 * strain, amount);
  body.rotation.y = lerp(body.rotation.y, .1 * Math.sin(phase), amount);
  for (const s of [-1, 1]) {
    const reach = s * Math.sin(phase), blade = s > 0 ? stab : 0;
    to('shoulder' + s, 2.42 + .42 * reach - .5 * strain + .5 * blade, s * (.3 + .12 * strain));
    to('elbow' + s, .5 - .34 * reach + .75 * strain + .5 * blade);
    to('hip' + s, .82 - .5 * reach + .35 * strain, s * .24);
    to('knee' + s, -1.3 + .62 * reach - .3 * strain);
    to('ankle' + s, .42);
  }
}
/** Turns the body so that its chest faces `into` and its head points along `up`. */
export function layAgainst(hunter: T.Group, into: T.Vector3, up: T.Vector3) {
  const back = into.clone().negate().normalize(), side = new T.Vector3().crossVectors(up, back).normalize(), head = new T.Vector3().crossVectors(back, side);
  hunter.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side, head, back));
}
