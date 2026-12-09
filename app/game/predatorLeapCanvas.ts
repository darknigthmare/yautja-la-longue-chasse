import type { PredatorLeapPlan } from "./systems/predatorLeapHunt";

/** World-space path and supported landing marker; no canvas-wide tint or gameplay mutation. */
export function drawPredatorLeapPreview(context: CanvasRenderingContext2D, plan: PredatorLeapPlan | null, stamina: number): void {
  if (!plan) return;
  const valid = plan.valid && stamina >= plan.staminaCost;
  context.save();
  context.strokeStyle = valid ? "#9af2c4" : "#ff986e";
  context.fillStyle = valid ? "#c2ffdf" : "#ffd2b8";
  context.lineWidth = 2;
  context.globalAlpha = 0.8;
  context.setLineDash([5, 6]);
  context.beginPath();
  plan.points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
  context.stroke();
  context.setLineDash([]);
  const landing = plan.landing ?? plan.points.at(-1);
  if (landing) {
    context.beginPath();
    context.ellipse(landing.x, landing.y, 26, 7, 0, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    if (valid) {
      context.moveTo(landing.x - 6, landing.y - 20); context.lineTo(landing.x, landing.y - 14); context.lineTo(landing.x + 6, landing.y - 20);
    } else {
      context.moveTo(landing.x - 6, landing.y - 24); context.lineTo(landing.x + 6, landing.y - 12);
      context.moveTo(landing.x + 6, landing.y - 24); context.lineTo(landing.x - 6, landing.y - 12);
    }
    context.stroke();
    context.font = "600 11px system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText(valid ? `Bond · ${Math.ceil(plan.staminaCost)} endurance` : stamina < plan.staminaCost ? "Endurance insuffisante" : "Trajectoire bloquée", landing.x, landing.y - 32);
  }
  context.restore();
}
