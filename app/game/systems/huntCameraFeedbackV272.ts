/** Cosmetic screen displacement in world pixels. The simulation owns both the
 * clock and the decaying strength; repainting a paused scene cannot advance it. */
export function sampleHuntCameraShakeV272(
  elapsedSeconds: number, strength: number, reducedMotion = false,
): number {
  if (reducedMotion || !Number.isFinite(elapsedSeconds) || elapsedSeconds < 0 ||
    !Number.isFinite(strength) || strength <= 0) return 0;
  // Interpolated value noise avoids a new random position for every paint and
  // keeps sub-frame samples continuous. No random state is stored in a save.
  const at = elapsedSeconds * 38;
  if (!Number.isFinite(at)) return 0;
  const frame = Math.floor(at), fraction = at - frame;
  const ease = fraction * fraction * (3 - 2 * fraction);
  const noise = (index: number) => {
    let value = (index ^ 0x5193a7d) >>> 0;
    value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
    value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
    return ((value ^ (value >>> 16)) >>> 0) / 0xffffffff - .5;
  };
  return (noise(frame) * (1 - ease) + noise(frame + 1) * ease) * strength;
}
