type P = {x: number; y: number; z: number};
/** Metres kept between the eye and the stone. */
export const eyeRoom = .34;
/** How far, from 0 to 1, the view may step back from the hunter to its place before stone stands between them. */
export function stepBack(from: P, to: P, blocked: (x: number, y: number, z: number) => boolean) {
  const long = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z), n = Math.ceil(long / .1); if (!n) return 1;
  const at = (a: number, b: number, k: number) => a + (b - a) * k;
  for (let i = 1; i <= n + Math.ceil(eyeRoom / .1); i++) if (blocked(at(from.x, to.x, i / n), at(from.y, to.y, Math.min(1, i / n)), at(from.z, to.z, i / n))) return Math.max(0, Math.min(1, ((i - 1) * long / n - eyeRoom) / long));
  return 1;
}
