/** The sanctuary emits one ring when its field first interrupts the duel. */
export interface SanctumPulse {
  x: number;
  y: number;
  startedAt: number;
}

export function drawSanctumPulse(ctx: CanvasRenderingContext2D, pulse: SanctumPulse,
  elapsed: number, reducedMotion: boolean) {
  const age = (elapsed - pulse.startedAt) / 1.2;
  if (age < 0 || age >= 1) return;
  const radius = reducedMotion ? 130 : 26 + age * 610;
  ctx.save();
  ctx.translate(pulse.x, pulse.y);
  ctx.globalAlpha = reducedMotion ? 0.57 : 0.76 * (1 - age);
  ctx.strokeStyle = "#ff936b";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius, radius * 0.70, 0, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.strokeStyle = "#ffcc98";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius + 7, radius * 0.70 + 5, 0, angle - 0.24, angle + 0.24);
    ctx.stroke();
  }
  ctx.restore();
}
