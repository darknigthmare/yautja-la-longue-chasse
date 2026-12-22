/** Inputs are scene samples, independent from the HUD and its colour scheme. */
export interface FpsHandLightV1 { readonly night: number; readonly flash: number }
const unit = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

/** Native passages have a painted sky rather than an island clock. Sample the
 * authored haze. Ignore non-RGB palettes and never guess a time of day. */
export function huntAmbientShadeV1(haze: string): number {
  if (!/^#[a-f0-9]{6}$/i.test(haze)) return 0;
  const rgb = Number.parseInt(haze.slice(1), 16);
  const light = (rgb >> 16) * .2126 + (rgb >> 8 & 255) * .7152 + (rgb & 255) * .0722;
  return .72 * unit(1 - light / 180);
}

/** Apply once per hand sprite (or once for a complete pose). Avoid filtering
 * every triangle of a perspective tile. Alpha and the cloak stay independent. */
export function fpsHandLightFilterV1(sample?: FpsHandLightV1): string {
  if (!sample) return 'none';
  const flash = unit(sample.flash), shade = unit(sample.night) * (1 - flash);
  if (!(shade || flash)) return 'none';
  const brightness = Math.round(100 - shade * 42 + flash * 22);
  const saturation = Math.round(100 - shade * 28 - flash * 12);
  return 'brightness(' + brightness + '%) saturate(' + saturation + '%)';
}
